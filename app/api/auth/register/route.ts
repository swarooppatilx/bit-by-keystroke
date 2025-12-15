import { NextRequest, NextResponse } from "next/server";
import connectToDB from "@/lib/mongoose";
import User from "@/models/User";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

export async function POST(req: NextRequest) {
    try {
        const { name, prn, password, confirmPassword } = await req.json();

        if (!name || !prn || !password || !confirmPassword) {
            return NextResponse.json({ error: "All fields are required" }, { status: 400 });
        }

        if (password !== confirmPassword) {
            return NextResponse.json({ error: "Passwords do not match" }, { status: 400 });
        }

        if (password.length < 6) {
            return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
        }

        await connectToDB();

        // Check if user already exists
        const existingUser = await User.findOne({ prn });

        if (existingUser) {
            return NextResponse.json({ error: "PRN already registered" }, { status: 409 });
        }

        // Create new user
        const newUser = new User({ name, prn, password });
        await newUser.save();

        const token = jwt.sign({ userId: newUser._id, prn: newUser.prn }, JWT_SECRET, {
            expiresIn: "12h",
        });

        const response = NextResponse.json(
            { success: true, user: { id: newUser._id, name: newUser.name, prn: newUser.prn } },
            { status: 201 }
        );

        response.cookies.set("authToken", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 12 * 60 * 60,
        });

        return response;
    } catch (error) {
        console.error("Registration error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
