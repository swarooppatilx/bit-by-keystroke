import { NextResponse } from "next/server";
import connectToDB from "@/lib/mongoose";
import Score from "@/models/Score";

export async function GET(request: Request) {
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
