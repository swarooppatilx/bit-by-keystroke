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
                serverSyncInterval: 5000,
                allowNetworkReconnect: true,
                assets: {
                    boot: "Press any key to get started. This is your warm-up round. Familiarize yourself with the keyboard and typing speed tracking.",
                    code: `function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}

function factorial(n) {
  return n === 0 ? 1 : n * factorial(n - 1);
}

function palindrome(str) {
  const clean = str.replace(/[^a-z0-9]/gi, '').toLowerCase();
  return clean === clean.split('').reverse().join('');
}`,
                    error: `function sumArray(arr) {
  let total = 0;
  for (let i = 0; i < arr.length; i++) {
    total += arr[i];
  }
  return total;
}

function findMax(arr) {
  let max = arr[0];
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] > max) {
      max = arr[i];
    }
  }
  return max;
}`,
                    errorCode: `function sumArray(ar) {
  let total = 0;
  for (let i = 0; i <= arr.length; i++) {
    total += arr[i];
  }
  return totl;
}

function findMax(arr) {
  let max = arr[0];
  for (let i = 1; i < arr.lenght; i++) {
    if (arr[i] > max) {
      max = arr[i]
    }
  }
  return max;
}`,
                    memory: [
                        "JavaScript",
                        "TypeScript",
                        "MongoDB",
                        "Express",
                        "Next.js",
                        "React",
                        "Tailwind",
                        "Keyboard",
                    ],
                },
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
            // Preserve assets if not provided in the update
            // Also filter out Mongoose metadata fields
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { assets, _id, __v, createdAt, updatedAt, ...updateFields } =
                body;

            // Preserve existing assets
            const existingAssets = config.assets;

            Object.assign(config, updateFields);

            // Restore assets if they weren't in the update
            if (!assets && existingAssets) {
                config.assets = existingAssets;
            } else if (assets) {
                config.assets = { ...existingAssets, ...assets };
            }
        }

        await config.save();

        return NextResponse.json(config, { status: 200 });
    } catch (error) {
        console.error("Failed to update config:", error);
        const errorMessage =
            error instanceof Error ? error.message : "Failed to update config";
        return NextResponse.json(
            { error: errorMessage },
            {
                status: 500,
            },
        );
    }
}
