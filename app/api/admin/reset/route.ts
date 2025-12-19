import { NextResponse } from "next/server";
import connectToDB from "@/lib/mongoose";
import GameConfig from "@/models/Admin";
import User from "@/models/User";
import Score from "@/models/Score";
import { isAdminAuthorized } from "@/lib/adminAuth";

export async function POST(request: Request) {
    try {
        if (!isAdminAuthorized(request.headers)) {
            return NextResponse.json({ error: "Unauthorized" }, {
                status: 401,
            });
        }

        await connectToDB();

        // Delete all users
        await User.deleteMany({});

        // Delete all scores
        await Score.deleteMany({});

        // Reset config to default
        await GameConfig.deleteMany({});

        // Create default config
        const elevenAM = new Date();
        elevenAM.setHours(21, 52, 0, 0);
        const startTime = elevenAM.getTime();
        const endTime = startTime + 4 * 60 * 60 * 1000; // 4 hours

        const defaultConfig = new GameConfig({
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
            memoryOrderMatters: false,
            errorFixingIgnoreWhitespace: false,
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

        await defaultConfig.save();

        return NextResponse.json({
            success: true,
            message: "Database reset successfully",
            usersDeleted: await User.countDocuments(),
            scoresDeleted: await Score.countDocuments(),
        }, { status: 200 });
    } catch (error) {
        console.error("Failed to reset database:", error);
        const errorMessage =
            error instanceof Error ? error.message : "Failed to reset database";
        return NextResponse.json(
            { error: errorMessage },
            {
                status: 500,
            },
        );
    }
}
