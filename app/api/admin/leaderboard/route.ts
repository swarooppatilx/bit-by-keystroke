import { NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import Score from "@/models/Score";
import { isAdminAuthorized } from "@/lib/adminAuth";

export async function DELETE(request: Request) {
    try {
        if (!isAdminAuthorized(request.headers)) {
            return NextResponse.json({ error: "Unauthorized" }, {
                status: 401,
            });
        }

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
            { status: 500 },
        );
    }
}
