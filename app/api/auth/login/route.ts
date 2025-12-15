import { NextRequest, NextResponse } from "next/server";
import connectToDB from "@/lib/mongoose";
import User from "@/models/User";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

export async function POST(req: NextRequest) {
    try {
        const { prn, password } = await req.json();

        if (!prn || !password) {
            return NextResponse.json({ error: "PRN and password are required" }, { status: 400 });
        }

        await connectToDB();

        const user = await User.findOne({ prn });

        if (!user || !(await user.comparePassword(password))) {
            return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
        }

        const token = jwt.sign({ userId: user._id, prn: user.prn }, JWT_SECRET, {
            expiresIn: "12h",
        });

        const response = NextResponse.json(
            { success: true, user: { id: user._id, name: user.name, prn: user.prn } },
            { status: 200 }
        );

        response.cookies.set("authToken", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 12 * 60 * 60,
        });

        return response;
    } catch (error) {
        console.error("Login error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
