"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { H1, H2, P, Muted } from "@/components/ui/typography";
import { RoundTimer } from "@/components/RoundTimer";
import { LiveMetricHUD } from "@/components/LiveMetricHUD";
import { TypingArea } from "@/components/TypingArea";
import { SplitView } from "@/components/SplitView";

type Round = 0 | 1 | 2 | 3;

const ROUND_DURATIONS_MS = {
    0: 15 * 60 * 1000, // 15 minutes
    1: 15 * 60 * 1000, // 15 minutes
    2: 15 * 60 * 1000, // 15 minutes
    3: 15 * 60 * 1000, // 15 minutes
};

const ROUND_NAMES = {
    0: "Boot-Up",
    1: "Code Typing",
    2: "Error Fixing",
    3: "Memory Typing",
};

interface RoundState {
    wpm: number;
    accuracy: number;
    timeRemaining: number;
    typedText: string;
    originalText: string;
    showIntro: boolean;
    isComplete: boolean;
}

export default function CompetitionPage() {
    const router = useRouter();
    const [currentRound, setCurrentRound] = useState<Round>(0);
    const [roundStates, setRoundStates] = useState<Record<Round, RoundState>>({
        0: { wpm: 0, accuracy: 0, timeRemaining: ROUND_DURATIONS_MS[0], typedText: "", originalText: "", showIntro: true, isComplete: false },
        1: { wpm: 0, accuracy: 0, timeRemaining: ROUND_DURATIONS_MS[1], typedText: "", originalText: "", showIntro: true, isComplete: false },
        2: { wpm: 0, accuracy: 0, timeRemaining: ROUND_DURATIONS_MS[2], typedText: "", originalText: "", showIntro: true, isComplete: false },
        3: { wpm: 0, accuracy: 0, timeRemaining: ROUND_DURATIONS_MS[3], typedText: "", originalText: "", showIntro: true, isComplete: false },
    });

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
    const [isLoading] = useState(false);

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
        // Redirect if not authenticated
        if (!user) {
            router.push("/login");
            return;
        }

        // Fetch assets for current round
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchRoundAsset(currentRound);
    }, [user, router, currentRound]);

    const updateRoundMetrics = (round: Round, timeRemaining: number) => {
        const state = roundStates[round];
        if (!state.originalText) return;

        const elapsedSeconds = (ROUND_DURATIONS_MS[round] - timeRemaining) / 1000;
        const typedCharacters = state.typedText.length;
        const wpm = (typedCharacters / 5) / (elapsedSeconds / 60) || 0;

        let accuracy = 0;
        if (state.originalText.length > 0) {
            const matchCount = Array.from(state.typedText).reduce((count, char, i) => {
                return count + (char === state.originalText[i] ? 1 : 0);
            }, 0);
            accuracy = (matchCount / state.originalText.length) * 100;
        }

        setRoundStates((prev) => ({
            ...prev,
            [round]: { ...prev[round], wpm, accuracy, timeRemaining },
        }));
    };

    const handleRoundComplete = async (round: Round) => {
        const state = roundStates[round];

        if (round > 0) {
            try {
                const res = await fetch("/api/competition/submit", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        round,
                        wpm: state.wpm,
                        accuracy: state.accuracy,
                        timeTaken: ROUND_DURATIONS_MS[round] - state.timeRemaining,
                        roundDuration: ROUND_DURATIONS_MS[round],
                    }),
                });

                if (!res.ok) {
                    console.error("Failed to submit score");
                }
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

    const handleTypedTextChange = (text: string) => {
        setRoundStates((prev) => ({
            ...prev,
            [currentRound]: { ...prev[currentRound], typedText: text },
        }));
    };

    if (isLoading || !user) return null;

    const state = roundStates[currentRound];

    const roundIntroTexts: Record<Round, string> = {
        0: "Boot-Up Round: This is your warm-up. Type freely to get comfortable. No score recorded.",
        1: "Code Typing Round: Type the code snippet exactly as shown, including all spaces and indentation.",
        2: "Error Fixing Round: The code has bugs. Type the corrected version exactly as it should be.",
        3: "Memory Round: Phase A (30s): Memorize the words. Phase B: Type what you remember.",
    };

    return (
        <div className="min-h-screen bg-slate-950 p-8">
            {/* Intro Dialog */}
            <Dialog open={state.showIntro} onOpenChange={() => setRoundStates((prev) => ({ ...prev, [currentRound]: { ...prev[currentRound], showIntro: false } }))}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="text-3xl">Round {currentRound}: {ROUND_NAMES[currentRound]}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <P>{roundIntroTexts[currentRound]}</P>
                        <div className="bg-slate-900 p-4 rounded-md">
                            <Muted className="!mt-0">Duration: {ROUND_DURATIONS_MS[currentRound] / 60000} minutes</Muted>
                            {currentRound > 0 && <Muted>Your score will be calculated and submitted automatically.</Muted>}
                        </div>
                        <Button
                            onClick={() => setRoundStates((prev) => ({ ...prev, [currentRound]: { ...prev[currentRound], showIntro: false } }))}
                            className="w-full"
                        >
                            Start Round
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <H1>Round {currentRound}: {ROUND_NAMES[currentRound]}</H1>
                    <div className="text-sm text-slate-400">
                        Student: <span className="font-semibold text-slate-50">{user.name}</span>
                    </div>
                </div>

                {/* Metrics HUD */}
                <LiveMetricHUD
                    wpm={state.wpm}
                    accuracy={state.accuracy}
                    timeRemaining={`${Math.floor(state.timeRemaining / 60000)}:${String(Math.floor((state.timeRemaining % 60000) / 1000)).padStart(2, "0")}`}
                />

                {/* Timer */}
                <RoundTimer
                    durationMs={ROUND_DURATIONS_MS[currentRound]}
                    onTimeUpdate={(remaining) => updateRoundMetrics(currentRound, remaining)}
                    onComplete={() => handleRoundComplete(currentRound)}
                />

                {/* Round Content */}
                {currentRound === 0 && (
                    <TypingArea
                        placeholder="Type freely to practice..."
                        value={state.typedText}
                        onChange={handleTypedTextChange}
                    />
                )}

                {currentRound === 1 && (
                    <SplitView
                        left={
                            <div>
                                <H2 className="border-0 mb-4">Code to Type</H2>
                                <pre className="text-sm font-mono text-slate-300 overflow-x-auto">{state.originalText}</pre>
                            </div>
                        }
                        right={
                            <TypingArea
                                placeholder="Type the code here..."
                                value={state.typedText}
                                onChange={handleTypedTextChange}
                                className="!p-0 border-0"
                            />
                        }
                    />
                )}

                {currentRound === 2 && (
                    <SplitView
                        left={
                            <div>
                                <H2 className="border-0 mb-4">Correct Code</H2>
                                <pre className="text-sm font-mono text-green-400 overflow-x-auto">{state.originalText}</pre>
                            </div>
                        }
                        right={
                            <TypingArea
                                placeholder="Type the corrected code here..."
                                value={state.typedText}
                                onChange={handleTypedTextChange}
                                className="!p-0 border-0"
                            />
                        }
                    />
                )}

                {currentRound === 3 && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Memory Typing</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="grid grid-cols-4 gap-2">
                                    {state.originalText.split("\n").map((word, idx) => (
                                        <div key={idx} className="bg-slate-900 p-3 rounded text-center font-semibold">
                                            {word}
                                        </div>
                                    ))}
                                </div>
                                <TypingArea
                                    placeholder="Type the words you remember (separated by spaces)..."
                                    value={state.typedText}
                                    onChange={handleTypedTextChange}
                                />
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
