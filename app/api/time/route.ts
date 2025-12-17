import { NextResponse } from "next/server";
import connectToDB from "@/lib/mongoose";
import GameConfig from "@/models/Admin";

export async function GET() {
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

        // Check if competition is active
        const competitionActive = now >= competitionStartTime &&
            now < competitionEndTime;
        const beforeStart = now < competitionStartTime;
        const afterEnd = now >= competitionEndTime;

        let currentRound = 0;
        let timeRemainingInRound = 0;
        let message = "";

        if (beforeStart) {
            message = "Competition has not started yet";
            currentRound = 0;
            timeRemainingInRound = 0;
        } else if (afterEnd) {
            message = "Competition has ended";
            currentRound = roundConfigs.length - 1;
            timeRemainingInRound = 0;
        } else {
            // Calculate which round we're in
            const elapsed = now - competitionStartTime;
            let accumulatedTime = 0;

            for (let i = 0; i < roundConfigs.length; i++) {
                const roundDuration = roundConfigs[i].durationMs;
                accumulatedTime += roundDuration;

                if (elapsed < accumulatedTime) {
                    currentRound = i;
                    timeRemainingInRound = accumulatedTime -
                        elapsed;
                    break;
                }
            }

            // If we've gone past all rounds
            if (elapsed >= accumulatedTime) {
                currentRound = roundConfigs.length - 1;
                timeRemainingInRound = 0;
                message = "All rounds completed";
            }
        }

        return NextResponse.json({
            timestamp: new Date().toISOString(),
            unix: now,
            competitionStartTime,
            competitionEndTime,
            competitionActive,
            beforeStart,
            afterEnd,
            currentRound,
            timeRemainingInRound,
            totalRounds: roundConfigs.length,
            message,
        });
    } catch (error) {
        console.error("Failed to fetch time:", error);
        return NextResponse.json({ error: "Failed to fetch time" }, {
            status: 500,
        });
    }
}
