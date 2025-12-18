import { NextResponse } from "next/server";
import connectToDB from "@/lib/mongoose";
import Score from "@/models/Score";
import { getClientIdentifier, rateLimit } from "@/lib/rateLimit";

export async function GET(request: Request) {
    // Rate limit: 30 requests per minute per IP
    const identifier = getClientIdentifier(request);
    const { allowed, remaining, resetTime } = rateLimit(identifier, {
        interval: 60000, // 1 minute
        maxRequests: 30,
    });

    if (!allowed) {
        return NextResponse.json(
            {
                error: "Too many requests",
                message:
                    "Rate limit exceeded. Please wait before requesting leaderboard again.",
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
        await connectToDB();

        const leaderboard = await Score.aggregate([
            {
                $group: {
                    _id: "$user",
                    totalScore: { $sum: "$finalScore" },
                },
            },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "userDetails",
                },
            },
            {
                $unwind: "$userDetails",
            },
            {
                $project: {
                    _id: 0,
                    userId: "$_id",
                    name: "$userDetails.name",
                    prn: "$userDetails.prn",
                    totalScore: 1,
                },
            },
            {
                $sort: { totalScore: -1 },
            },
            {
                $limit: 100,
            },
        ]);

        return NextResponse.json({ leaderboard }, { status: 200 });
    } catch (error) {
        console.error("Leaderboard error:", error);
        return NextResponse.json({ error: "Internal server error" }, {
            status: 500,
        });
    }
}
