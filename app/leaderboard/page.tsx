"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { H1, H2, P, Muted } from "@/components/ui/typography";
import { Badge } from "@/components/ui/badge";
import { LoadingScreen } from "@/components/ui/spinner";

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
    const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const inFlightRef = useRef(false);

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

        // Initial load + poll every 10 seconds while this page is open.
        void fetchLeaderboard();

        if (pollingRef.current) clearInterval(pollingRef.current);
        pollingRef.current = setInterval(() => {
            void fetchLeaderboard();
        }, 10000);

        return () => {
            if (pollingRef.current) {
                clearInterval(pollingRef.current);
                pollingRef.current = null;
            }
        };
    }, [user, router]);

    const fetchLeaderboard = async () => {
        if (inFlightRef.current) return;
        inFlightRef.current = true;
        try {
            const res = await fetch("/api/leaderboard", { cache: "no-store" });
            const data = await res.json();
            setLeaderboard(data.leaderboard || []);
        } catch (error) {
            console.error("Failed to fetch leaderboard:", error);
        } finally {
            inFlightRef.current = false;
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
        return <LoadingScreen message="Loading leaderboard..." />;
    }

    return (
        <div className="min-h-screen bg-background">
            <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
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
                <Card>
                    <CardContent className="pt-6 space-y-4 text-center">
                        <H2>Congratulations</H2>
                        <P className="text-lg">
                            Thank you for participating in <span className="font-semibold">Bit-by-Keystroke</span>
                        </P>
                        <div className="space-y-2">
                            <div className="text-sm text-muted-foreground">
                                Your ranking: <Badge className="ml-2 px-3 py-1">{userRank > 0 ? `#${userRank}` : "N/A"}</Badge>
                            </div>
                            {leaderboard.length > 0 && leaderboard[0] && (
                                <P className="text-muted-foreground">
                                    Top score: <span className="font-semibold">{leaderboard[0].totalScore}</span>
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
                            <div className="overflow-x-auto max-h-150 overflow-y-auto">
                                <Table>
                                    <TableHeader className="sticky top-0 bg-card z-10">
                                        <TableRow>
                                            <TableHead className="w-20 bg-card">Rank</TableHead>
                                            <TableHead className="bg-card">Name</TableHead>
                                            <TableHead className="bg-card">PRN</TableHead>
                                            <TableHead className="text-right bg-card">Total Score</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {leaderboard.map((entry, index) => {
                                            const isCurrentUser = entry.userId === user.id;
                                            return (
                                                <TableRow
                                                    key={entry.userId}
                                                    className={isCurrentUser ? "bg-muted-background" : ""}
                                                >
                                                    <TableCell className="font-semibold">
                                                        #{index + 1}
                                                    </TableCell>
                                                    <TableCell>
                                                        {entry.name}
                                                        {isCurrentUser && <Badge className="ml-2">You</Badge>}
                                                    </TableCell>
                                                    <TableCell className="text-muted-foreground">{entry.prn}</TableCell>
                                                    <TableCell className="text-right font-semibold text-lg">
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
            </div>
        </div>
    );
}
