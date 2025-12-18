import { NextResponse } from "next/server";
import connectToDB from "@/lib/mongoose";
import GameConfig from "@/models/Admin";
import { isAdminAuthorized } from "@/lib/adminAuth";

export async function GET() {
    try {
        await connectToDB();

        let config = await GameConfig.findOne();

        // Create default config if it doesn't exist
        if (!config) {
            const elevenAM = new Date();
            elevenAM.setHours(21, 52, 0, 0);
            const startTime = elevenAM.getTime();
            const endTime = startTime + 4 * 60 * 60 * 1000; // 4 hours

            config = new GameConfig({
                competitionStartTime: startTime,
                competitionEndTime: endTime,
                maxRounds: 4,
                waitingPeriodMs: 30000,
                roundConfigs: [
                    {
                        roundNumber: 0,
                        durationMs: 15 * 60 * 1000,
                        roundName: "Boot-Up",
                        description:
                            "Warm-up round. Type freely to get comfortable.",
                        scoringFormula: {
                            wpmWeight: 0.5,
                            accuracyWeight: 0.5,
                            speedBonusMax: 10,
                        },
                    },
                    {
                        roundNumber: 1,
                        durationMs: 15 * 60 * 1000,
                        roundName: "Code Typing",
                        description: "Type the displayed code snippet.",
                        scoringFormula: {
                            wpmWeight: 0.3,
                            accuracyWeight: 0.7,
                            speedBonusMax: 5,
                        },
                    },
                    {
                        roundNumber: 2,
                        durationMs: 15 * 60 * 1000,
                        roundName: "Error Fixing",
                        description: "Fix the buggy code snippet.",
                        scoringFormula: {
                            wpmWeight: 0.2,
                            accuracyWeight: 0.8,
                            speedBonusMax: 10,
                        },
                    },
                    {
                        roundNumber: 3,
                        durationMs: 15 * 60 * 1000,
                        roundName: "Memory Typing",
                        description: "Type words from memory.",
                        scoringFormula: {
                            wpmWeight: 0.5,
                            accuracyWeight: 0.5,
                            speedBonusMax: 10,
                        },
                    },
                ],
                copyCasteDisabled: true,
                tabSwitchDisqualification: true,
                serverSyncInterval: 100,
                allowNetworkReconnect: true,
            });

            await config.save();
        }

        return NextResponse.json(config, { status: 200 });
    } catch (error) {
        console.error("Failed to fetch config:", error);
        return NextResponse.json({ error: "Failed to fetch config" }, {
            status: 500,
        });
    }
}

export async function PUT(request: Request) {
    try {
        if (!isAdminAuthorized(request.headers)) {
            return NextResponse.json({ error: "Unauthorized" }, {
                status: 401,
            });
        }

        await connectToDB();
        const body = await request.json();

        let config = await GameConfig.findOne();

        if (!config) {
            config = new GameConfig(body);
        } else {
            Object.assign(config, body);
        }

        await config.save();

        return NextResponse.json(config, { status: 200 });
    } catch (error) {
        console.error("Failed to update config:", error);
        return NextResponse.json({ error: "Failed to update config" }, {
            status: 500,
        });
    }
}
