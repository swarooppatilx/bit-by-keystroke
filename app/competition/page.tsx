"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { H1, Muted, P } from "@/components/ui/typography";
import { RoundTimer } from "@/components/RoundTimer";
import { MonkeytypeTyping } from "@/components/MonkeytypeTyping";
import { RoundConfig, GameConfig } from "@/models/Admin";

type Round = 0 | 1 | 2 | 3;

interface RoundState {
    wpm: number;
    accuracy: number;
    timeRemaining: number;
    typedText: string;
    originalText: string;
    showIntro: boolean;
    memoryPhase?: "memorizing" | "typing";
}

export default function CompetitionPage() {
    const router = useRouter();
    const [currentRound, setCurrentRound] = useState<Round>(0);
    const [roundDurations, setRoundDurations] = useState<Record<Round, number>>({
        0: 15 * 60 * 1000,
        1: 15 * 60 * 1000,
        2: 15 * 60 * 1000,
        3: 15 * 60 * 1000,
    });
    const [roundNames, setRoundNames] = useState<Record<Round, string>>({
        0: "Boot-Up",
        1: "Code Typing",
        2: "Error Fixing",
        3: "Memory Typing",
    });
    const [roundStates, setRoundStates] = useState<Record<Round, RoundState>>({
        0: { wpm: 0, accuracy: 0, timeRemaining: 15 * 60 * 1000, typedText: "", originalText: "", showIntro: true },
        1: { wpm: 0, accuracy: 0, timeRemaining: 15 * 60 * 1000, typedText: "", originalText: "", showIntro: true },
        2: { wpm: 0, accuracy: 0, timeRemaining: 15 * 60 * 1000, typedText: "", originalText: "", showIntro: true },
        3: { wpm: 0, accuracy: 0, timeRemaining: 15 * 60 * 1000, typedText: "", originalText: "", showIntro: true, memoryPhase: "memorizing" },
    });

    const [user] = useState<{ id: string; name: string; prn: string } | null>(() => {
        if (typeof window === "undefined") return null;
        try {
            const userData = localStorage.getItem("user");
            return userData ? JSON.parse(userData) : null;
        } catch {
            return null;
        }
    });

    // Fetch game configuration
    const fetchGameConfig = async () => {
        try {
            const res = await fetch("/api/admin/config");
            if (!res.ok) throw new Error("Failed to fetch config");
            const config: GameConfig = await res.json();

            const durations: Record<Round, number> = { 0: 15 * 60 * 1000, 1: 15 * 60 * 1000, 2: 15 * 60 * 1000, 3: 15 * 60 * 1000 };
            const names: Record<Round, string> = { 0: "Boot-Up", 1: "Code Typing", 2: "Error Fixing", 3: "Memory Typing" };

            config.roundConfigs.forEach((roundConfig: RoundConfig) => {
                if (roundConfig.roundNumber >= 0 && roundConfig.roundNumber <= 3) {
                    durations[roundConfig.roundNumber as Round] = roundConfig.durationMs;
                    names[roundConfig.roundNumber as Round] = roundConfig.roundName;
                }
            });

            setRoundDurations(durations);
            setRoundNames(names);
        } catch (error) {
            console.error("Failed to fetch game config:", error);
        }
    };

    useEffect(() => {
        fetchGameConfig();
        const interval = setInterval(fetchGameConfig, 5000);
        return () => clearInterval(interval);
    }, []);

    const fetchRoundAsset = async (round: Round) => {
        try {
            const assetType = round === 0 ? "boot" : round === 1 ? "code" : round === 2 ? "error" : "memory";
            const res = await fetch(`/api/competition/assets?type=${assetType}`);
            const data = await res.json();

            setRoundStates((prev) => ({
                ...prev,
                [round]: {
                    ...prev[round],
                    originalText: Array.isArray(data.asset) ? data.asset.join("\n") : data.asset,
                },
            }));
        } catch (error) {
            console.error("Failed to fetch asset:", error);
        }
    };

    useEffect(() => {
        if (!user) {
            router.push("/login");
            return;
        }
        fetchRoundAsset(currentRound);
    }, [user, router, currentRound]);

    // Memory round: Switch to typing phase after 30 seconds
    useEffect(() => {
        if (currentRound === 3 && roundStates[3].memoryPhase === "memorizing") {
            const timer = setTimeout(() => {
                setRoundStates(prev => ({
                    ...prev,
                    3: { ...prev[3], memoryPhase: "typing" }
                }));
            }, 30000); // 30 seconds
            return () => clearTimeout(timer);
        }
    }, [currentRound, roundStates]);

    const updateRoundMetrics = (round: Round, timeRemaining: number) => {
        setRoundStates((prev) => ({
            ...prev,
            [round]: { ...prev[round], timeRemaining },
        }));
    };

    const handleTypingChange = (typedText: string, wpm: number, accuracy: number) => {
        setRoundStates((prev) => ({
            ...prev,
            [currentRound]: { ...prev[currentRound], typedText, wpm, accuracy },
        }));
    };

    const handleRoundComplete = async (round: Round) => {
        const state = roundStates[round];

        if (round > 0) {
            try {
                await fetch("/api/competition/submit", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        round,
                        wpm: state.wpm,
                        accuracy: state.accuracy,
                        timeTaken: roundDurations[round] - state.timeRemaining,
                        roundDuration: roundDurations[round],
                    }),
                });
            } catch (error) {
                console.error("Submission error:", error);
            }
        }

        if (round < 3) {
            const nextRound = (round + 1) as Round;
            setCurrentRound(nextRound);
            fetchRoundAsset(nextRound);
            setRoundStates((prev) => ({
                ...prev,
                [nextRound]: { ...prev[nextRound], showIntro: true },
            }));
        } else {
            router.push("/leaderboard");
        }
    };

    if (!user) return null;

    const state = roundStates[currentRound];

    const roundIntroTexts: Record<Round, string> = {
        0: "Warm-up round. Type freely to familiarize yourself with the keyboard. No score recorded.",
        1: "Type the code snippet exactly as shown, including all spaces and indentation.",
        2: "The code has bugs. Type the corrected version exactly as it should be.",
        3: "Memorize the words for 30 seconds, then type them from memory.",
    };

    return (
        <div className="min-h-screen bg-background">
            <Dialog open={state.showIntro} onOpenChange={() => setRoundStates((prev) => ({ ...prev, [currentRound]: { ...prev[currentRound], showIntro: false } }))}>
                <DialogContent>
                    <DialogHeader>
                        <div className="flex items-center gap-2">
                            <DialogTitle>Round {currentRound}: {roundNames[currentRound]}</DialogTitle>
                            <Badge variant="outline">Round {currentRound + 1}/4</Badge>
                        </div>
                    </DialogHeader>
                    <div className="space-y-4">
                        <P>{roundIntroTexts[currentRound]}</P>
                        <Separator />
                        <div className="bg-muted-background p-4 rounded-lg space-y-2">
                            <div className="flex justify-between items-center">
                                <Muted>Duration</Muted>
                                <Badge>{roundDurations[currentRound] / 60000} minutes</Badge>
                            </div>
                            {currentRound > 0 && <Muted className="text-xs">Score calculated automatically based on WPM and accuracy</Muted>}
                        </div>
                        <Button onClick={() => setRoundStates((prev) => ({ ...prev, [currentRound]: { ...prev[currentRound], showIntro: false } }))} className="w-full">
                            Start Round {currentRound}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <H1>Round {currentRound}: {roundNames[currentRound]}</H1>
                        <Badge variant="outline">Round {currentRound + 1}/4</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                        <Muted>{user.name}</Muted>
                        <Badge variant="outline">{user.prn}</Badge>
                    </div>
                </div>

                {/* Progress Indicator */}
                <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                        <Muted>Competition Progress</Muted>
                        <Muted>{currentRound + 1} of 4 rounds</Muted>
                    </div>
                    <Progress value={(currentRound + 1) * 25} className="h-2" />
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-4">
                    <Card>
                        <CardContent className="p-4 space-y-1">
                            <div className="flex justify-between items-center">
                                <Muted>WPM</Muted>
                                <Badge variant={state.wpm > 40 ? "outline" : "default"}>
                                    {state.wpm > 40 ? "Good" : "Keep going"}
                                </Badge>
                            </div>
                            <p className="text-2xl font-mono font-semibold">{Math.round(state.wpm)}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4 space-y-1">
                            <div className="flex justify-between items-center">
                                <Muted>Accuracy</Muted>
                                <Badge variant={state.accuracy > 90 ? "outline" : "default"}>
                                    {state.accuracy > 90 ? "Excellent" : "Focus"}
                                </Badge>
                            </div>
                            <p className="text-2xl font-mono font-semibold">{Math.round(state.accuracy)}%</p>
                            <Progress value={state.accuracy} className="h-1" />
                        </CardContent>
                    </Card>
                </div>

                {/* Timer with Progress */}
                <Card>
                    <CardContent className="p-4">
                        <RoundTimer
                            key={`timer-${currentRound}-${roundDurations[currentRound]}`}
                            durationMs={roundDurations[currentRound]}
                            onTimeUpdate={(remaining) => updateRoundMetrics(currentRound, remaining)}
                            onComplete={() => handleRoundComplete(currentRound)}
                        />
                    </CardContent>
                </Card>

                {(currentRound === 0 || currentRound === 1 || currentRound === 2) && state.originalText && (
                    <MonkeytypeTyping
                        text={state.originalText}
                        onTypingChange={handleTypingChange}
                    />
                )}

                {currentRound === 3 && (
                    <div className="space-y-6">
                        {state.memoryPhase === "memorizing" && (
                            <Card>
                                <CardContent className="p-8">
                                    <div className="flex justify-between items-center mb-6">
                                        <P className="text-center">Memorize these words (30 seconds)</P>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setRoundStates(prev => ({
                                                ...prev,
                                                3: { ...prev[3], memoryPhase: "typing" }
                                            }))}
                                        >
                                            Skip to Typing
                                        </Button>
                                    </div>
                                    <div className="grid grid-cols-4 md:grid-cols-6 gap-4">
                                        {state.originalText.split("\n").map((word, idx) => (
                                            <div key={idx} className="bg-muted-background p-4 rounded-lg text-center font-semibold">
                                                {word}
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                        {state.memoryPhase === "typing" && state.originalText && (
                            <MonkeytypeTyping
                                text={state.originalText.split("\n").join(" ")}
                                onTypingChange={handleTypingChange}
                            />
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
