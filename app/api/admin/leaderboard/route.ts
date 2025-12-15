import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import Score from "@/models/Score";

export async function DELETE(req: NextRequest) {
    try {
        await connectDB();

        // Delete all scores
        const result = await Score.deleteMany({});

        return NextResponse.json({
            success: true,
            message: "Leaderboard reset successfully",
            deletedCount: result.deletedCount,
        });
    } catch (error) {
        console.error("Failed to reset leaderboard:", error);
        return NextResponse.json(
            { error: "Failed to reset leaderboard" },
            { status: 500 }
        );
    }
}
