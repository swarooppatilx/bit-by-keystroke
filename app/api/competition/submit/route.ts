import { NextRequest, NextResponse } from "next/server";
import connectToDB from "@/lib/mongoose";
import Score from "@/models/Score";
import jwt from "jsonwebtoken";
import { getClientIdentifier, rateLimit } from "@/lib/rateLimit";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

function calculateScore(
    round: number,
    wpm: number,
    accuracy: number,
    timeTaken: number,
    roundDuration: number,
): number {
    const timeRemaining = Math.max(0, roundDuration - timeTaken);
    const timeMultiplier = 1 + timeRemaining / roundDuration * 0.3; // 0-30% bonus

    if (round === 0) {
        // Boot-Up: No score
        return 0;
    }

    if (round === 1) {
        // Code Typing: Balanced WPM and Accuracy
        const baseScore = (wpm * 10 + accuracy * 5) / 2;
        return Math.round(baseScore * timeMultiplier);
    }

    if (round === 2) {
        // Error Fixing: Heavy accuracy weighting
        const baseScore = accuracy * 8 + wpm * 2;
        const timeFactor = 1 + timeRemaining / roundDuration * 0.1; // 0-10% bonus
        return Math.round(baseScore * timeFactor);
    }

    if (round === 3) {
        // Memory: Complex scoring
        const baseScore = wpm * 15 + accuracy * 5;
        return Math.round(baseScore * timeMultiplier);
    }

    return 0;
}

export async function POST(req: NextRequest) {
    // Rate limit: 30 submissions per minute per IP
    const identifier = getClientIdentifier(req);
    const { allowed, remaining, resetTime } = rateLimit(identifier, {
        interval: 60000, // 1 minute
        maxRequests: 30,
    });

    if (!allowed) {
        return NextResponse.json(
            {
                error: "Too many submissions",
                message:
                    "Rate limit exceeded. Please wait before submitting again.",
                resetTime,
            },
            {
                status: 429,
                headers: {
                    "X-RateLimit-Limit": "30",
                    "X-RateLimit-Remaining": "0",
                    "X-RateLimit-Reset": new Date(resetTime).toISOString(),
                    "Retry-After": Math.ceil((resetTime - Date.now()) / 1000)
                        .toString(),
                },
            },
        );
    }

    try {
        const token = req.cookies.get("authToken")?.value;

        if (!token) {
            return NextResponse.json({ error: "Unauthorized" }, {
                status: 401,
            });
        }

        let userId: string;
        try {
            const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
            userId = decoded.userId;
        } catch {
            return NextResponse.json({ error: "Invalid token" }, {
                status: 401,
            });
        }

        const { round, wpm, accuracy, timeTaken, roundDuration } = await req
            .json();

        if (
            round === undefined || wpm === undefined ||
            accuracy === undefined || timeTaken === undefined
        ) {
            return NextResponse.json({ error: "Missing required fields" }, {
                status: 400,
            });
        }

        await connectToDB();

        const finalScore = calculateScore(
            round,
            wpm,
            accuracy,
            timeTaken,
            roundDuration || 900000,
        );

        // Use findOneAndUpdate with upsert to prevent duplicate key errors
        // This allows users to resubmit and update their score if needed
        const score = await Score.findOneAndUpdate(
            { user: userId, round },
            {
                wpm,
                accuracy,
                timeTaken,
                finalScore,
            },
            {
                upsert: true, // Create if doesn't exist, update if exists
                new: true, // Return the updated document
                runValidators: true,
            },
        );

        return NextResponse.json({ success: true, score: finalScore }, {
            status: 201,
        });
    } catch (error) {
        console.error("Score submission error:", error);
        return NextResponse.json({ error: "Internal server error" }, {
            status: 500,
        });
    }
}
