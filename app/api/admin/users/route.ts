import { NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import User from "@/models/User";

export async function GET() {
    try {
        await connectDB();

        const users = await User.find({})
            .select("name prn createdAt")
            .sort({ createdAt: -1 })
            .lean();

        return NextResponse.json({
            success: true,
            users: users.map(user => ({
                id: user._id.toString(),
                name: user.name,
                prn: user.prn,
                registeredAt: user.createdAt,
            })),
            count: users.length,
        });
    } catch (error) {
        console.error("Failed to fetch users:", error);
        return NextResponse.json(
            { error: "Failed to fetch users" },
            { status: 500 }
        );
    }
}
