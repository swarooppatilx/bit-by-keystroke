"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { H1, H2, P, Muted } from "@/components/ui/typography";
import { Badge } from "@/components/ui/badge";

interface LeaderboardEntry {
    userId: string;
    name: string;
    prn: string;
    totalScore: number;
}

export default function LeaderboardPage() {
    const router = useRouter();
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Initialize user from localStorage synchronously to avoid setState in effect
    const [user] = useState<{ id: string; name: string; prn: string } | null>(() => {
        if (typeof window === "undefined") return null;

        try {
            const userData = localStorage.getItem("user");
            return userData ? JSON.parse(userData) : null;
        } catch {
            return null;
        }
    });

    useEffect(() => {
        // Redirect if not authenticated
        if (!user) {
            router.push("/login");
            return;
        }

        fetchLeaderboard();
    }, [user, router]);

    const fetchLeaderboard = async () => {
        try {
            const res = await fetch("/api/leaderboard");
            const data = await res.json();
            setLeaderboard(data.leaderboard || []);
        } catch (error) {
            console.error("Failed to fetch leaderboard:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleLogout = async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        localStorage.removeItem("user");
        router.push("/login");
    };

    const handleRestart = () => {
        router.push("/");
    };

    const userRank = leaderboard.findIndex((entry) => entry.userId === user?.id) + 1;

    if (isLoading || !user) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <p className="text-slate-400">Loading leaderboard...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <H1>Final Results</H1>
                    <div className="flex gap-4">
                        <Button variant="outline" onClick={handleRestart}>
                            Home
                        </Button>
                        <Button variant="outline" onClick={handleLogout}>
                            Logout
                        </Button>
                    </div>
                </div>

                {/* Congratulations Card */}
                <Card className="bg-gradient-to-r from-slate-900 to-slate-800 border-slate-600">
                    <CardContent className="pt-6 space-y-4 text-center">
                        <H2 className="border-0 text-3xl">🎉 Congratulations!</H2>
                        <P className="text-lg">
                            Thank you for participating in <span className="font-bold text-slate-50">Bit-by-Keystroke</span>
                        </P>
                        <div className="space-y-2">
                            <P className="text-slate-300">
                                Your ranking: <Badge className="ml-2 px-3 py-1 text-lg">{userRank > 0 ? `#${userRank}` : "N/A"}</Badge>
                            </P>
                            {leaderboard.length > 0 && leaderboard[0] && (
                                <P className="text-slate-300">
                                    Top score: <span className="font-semibold text-slate-50">{leaderboard[0].totalScore}</span>
                                </P>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Leaderboard Table */}
                <Card>
                    <CardHeader>
                        <CardTitle>Final Leaderboard Rankings</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {leaderboard.length > 0 ? (
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-20">Rank</TableHead>
                                            <TableHead>Name</TableHead>
                                            <TableHead>PRN</TableHead>
                                            <TableHead className="text-right">Total Score</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {leaderboard.map((entry, index) => {
                                            const isCurrentUser = entry.userId === user.id;
                                            return (
                                                <TableRow
                                                    key={entry.userId}
                                                    className={isCurrentUser ? "bg-slate-900" : ""}
                                                >
                                                    <TableCell className="font-bold">
                                                        {index === 0 && "🥇"}
                                                        {index === 1 && "🥈"}
                                                        {index === 2 && "🥉"}
                                                        {index > 2 && `#${index + 1}`}
                                                    </TableCell>
                                                    <TableCell>
                                                        {entry.name}
                                                        {isCurrentUser && <Badge className="ml-2">You</Badge>}
                                                    </TableCell>
                                                    <TableCell className="text-slate-400">{entry.prn}</TableCell>
                                                    <TableCell className="text-right font-bold text-lg">
                                                        {entry.totalScore}
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    </TableBody>
                                </Table>
                            </div>
                        ) : (
                            <Muted>No results available yet.</Muted>
                        )}
                    </CardContent>
                </Card>

                {/* Next Steps Card */}
                <Card className="bg-slate-900">
                    <CardHeader>
                        <CardTitle>What&apos;s Next?</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <ul className="space-y-2 text-slate-300">
                            <li>✓ Check your ranking on the leaderboard</li>
                            <li>✓ Share your results with friends</li>
                            <li>✓ Return to Home to take the competition again</li>
                        </ul>
                        <Button onClick={handleRestart} className="w-full mt-4">
                            Return to Home
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
