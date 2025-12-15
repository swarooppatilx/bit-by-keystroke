import { NextResponse } from "next/server";

export async function GET() {
    return NextResponse.json({
        timestamp: new Date().toISOString(),
        unix: Date.now(),
        competitionStartTime: new Date(new Date().toDateString() + " 11:00:00").getTime(),
    });
}
