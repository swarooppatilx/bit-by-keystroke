import { NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import User from "@/models/User";
import { isAdminAuthorized } from "@/lib/adminAuth";

export async function GET(request: Request) {
    try {
        if (!isAdminAuthorized(request.headers)) {
            return NextResponse.json({ error: "Unauthorized" }, {
                status: 401,
            });
        }

        await connectDB();

        const users = await User.find({})
            .select("name prn createdAt")
            .sort({ createdAt: -1 })
            .lean();

        return NextResponse.json({
            success: true,
            users: users.map((user) => ({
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
            { status: 500 },
        );
    }
}
