import { NextResponse } from "next/server";
import connectToDB from "@/lib/mongoose";
import GameConfig from "@/models/Admin";
import { getClientIdentifier, rateLimit } from "@/lib/rateLimit";

export async function GET(request: Request) {
    // Rate limit: 20 requests per 10 seconds per IP
    const identifier = getClientIdentifier(request);
    const { allowed, remaining, resetTime } = rateLimit(identifier, {
        interval: 10000, // 10 seconds
        maxRequests: 20,
    });

    if (!allowed) {
        return NextResponse.json(
            {
                error: "Too many requests",
                message: "Rate limit exceeded. Please try again later.",
                resetTime,
            },
            {
                status: 429,
                headers: {
                    "X-RateLimit-Limit": "20",
                    "X-RateLimit-Remaining": "0",
                    "X-RateLimit-Reset": new Date(resetTime).toISOString(),
                    "Retry-After": Math.ceil((resetTime - Date.now()) / 1000)
                        .toString(),
                },
            },
        );
    }

    try {
        await connectToDB();
        const config = await GameConfig.findOne();

        const now = Date.now();

        if (!config) {
            return NextResponse.json({
                timestamp: new Date().toISOString(),
                unix: now,
                competitionStartTime: now,
                competitionEndTime: now + 4 * 60 * 60 * 1000,
                competitionActive: false,
                currentRound: 0,
                timeRemainingInRound: 0,
                message: "Competition not configured",
            });
        }

        const { competitionStartTime, competitionEndTime, roundConfigs } =
            config;

        const startTime = competitionStartTime;
        const configuredEndTime = competitionEndTime;

        const WAITING_PERIOD =
            typeof (config as { waitingPeriodMs?: unknown }).waitingPeriodMs ===
                "number"
                ? Math.max(
                    0,
                    (config as { waitingPeriodMs: number }).waitingPeriodMs
                )
                : 30000;
        const scheduleDuration = (roundConfigs as Array<{ durationMs: number }>)
            .reduce(
                (sum: number, round) =>
                    sum + WAITING_PERIOD + (round.durationMs || 0),
                0,
            );
        const scheduleEndTime = startTime + scheduleDuration;
        const endTime = Math.min(configuredEndTime, scheduleEndTime);

        // Check if competition is active (based on schedule)
        const beforeStart = now < startTime;
        const afterEnd = now >= endTime;
        const competitionActive = !beforeStart && !afterEnd;

        let currentRound = 0;
        let timeRemainingInRound = 0;
        let message = "";
        let isWaitingPhase = false;
        let nextTransitionUnixMs: number | null = null;

        if (beforeStart) {
            message = "Competition has not started yet";
            currentRound = 0;
            timeRemainingInRound = 0;
            nextTransitionUnixMs = startTime;
        } else if (afterEnd) {
            message = "Competition has ended";
            currentRound = roundConfigs.length - 1;
            timeRemainingInRound = 0;
            nextTransitionUnixMs = null;
        } else {
            // Calculate which round we're in (with configurable waiting period per round)
            const elapsed = now - startTime;
            let accumulatedTime = 0;

            for (let i = 0; i < roundConfigs.length; i++) {
                const roundDuration = roundConfigs[i].durationMs;
                const totalRoundTime = WAITING_PERIOD + roundDuration;
                const roundStartOffset = accumulatedTime;
                accumulatedTime += totalRoundTime;
                const roundStartUnixMs = startTime + roundStartOffset;
                const typingStartUnixMs = roundStartUnixMs + WAITING_PERIOD;
                const roundEndUnixMs = roundStartUnixMs + totalRoundTime;

                if (elapsed < accumulatedTime) {
                    currentRound = i;
                    const timeIntoRound = elapsed -
                        (accumulatedTime - totalRoundTime);

                    // Check if we're in the waiting period
                    if (timeIntoRound < WAITING_PERIOD) {
                        isWaitingPhase = true;
                        timeRemainingInRound = WAITING_PERIOD - timeIntoRound;
                        message = `Round ${i} - Reading period`;
                        nextTransitionUnixMs = Math.min(
                            typingStartUnixMs,
                            endTime,
                        );
                    } else {
                        isWaitingPhase = false;
                        timeRemainingInRound = accumulatedTime - elapsed;
                        message = "";
                        nextTransitionUnixMs = Math.min(
                            roundEndUnixMs,
                            endTime,
                        );
                    }
                    break;
                }
            }

            // If we've gone past all rounds, treat as ended (even if configuredEndTime is later)
            if (elapsed >= accumulatedTime) {
                currentRound = Math.max(0, roundConfigs.length - 1);
                timeRemainingInRound = 0;
                message = "All rounds completed";
                nextTransitionUnixMs = endTime;
            }
        }

        return NextResponse.json(
            {
                timestamp: new Date().toISOString(),
                unix: now,
                competitionStartTime: startTime,
                competitionEndTime: endTime,
                competitionActive,
                beforeStart,
                afterEnd,
                currentRound,
                timeRemainingInRound,
                totalRounds: roundConfigs.length,
                message,
                isWaitingPhase,
                nextTransitionUnixMs,
            },
            {
                headers: {
                    "X-RateLimit-Limit": "20",
                    "X-RateLimit-Remaining": remaining.toString(),
                    "X-RateLimit-Reset": new Date(resetTime).toISOString(),
                },
            },
        );
    } catch (error) {
        console.error("Error fetching server time:", error);
        return NextResponse.json({ error: "Failed to fetch time" }, {
            status: 500,
        });
    }
}
