"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { H1, Muted, P } from "@/components/ui/typography";
import { RoundTimer } from "@/components/RoundTimer";
import { MonkeytypeTyping } from "@/components/MonkeytypeTyping";
import { SplitView } from "@/components/SplitView";
import { CodeEditor } from "@/components/CodeEditor";
import { RoundConfig, GameConfig } from "@/models/Admin";
import MemoryType from "@/components/MemoryType";

type Round = 0 | 1 | 2 | 3;

interface ServerTimeResponse {
	unix: number;
	competitionStartTime: number;
	competitionEndTime: number;
	competitionActive: boolean;
	beforeStart: boolean;
	afterEnd: boolean;
	currentRound: number;
	timeRemainingInRound: number;
	totalRounds: number;
	message?: string;
}

interface RoundState {
	wpm: number;
	accuracy: number;
	timeRemaining: number;
	typedText: string;
	originalText: string;
	correctText?: string;
	showIntro: boolean;
	memoryPhase?: "memorizing" | "typing";
	isCompleted: boolean;
	submittedAt?: number;
	timerExpired?: boolean;
}

export default function CompetitionPage() {
	const router = useRouter();
	const [currentRound, setCurrentRound] = useState<Round>(0);
	const [serverTimeRemaining, setServerTimeRemaining] = useState(0);
	const lastSyncedRoundRef = useRef<Round>(0);
	const [competitionState, setCompetitionState] = useState<{
		active: boolean;
		beforeStart: boolean;
		afterEnd: boolean;
		message: string;
	}>({
		active: false,
		beforeStart: true,
		afterEnd: false,
		message: "Loading...",
	});
	const [gameConfig, setGameConfig] = useState<GameConfig | null>(null);
	const [memoryOrderMatters, setMemoryOrderMatters] = useState(false);
	const [errorFixingIgnoreWhitespace, setErrorFixingIgnoreWhitespace] = useState(false);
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
	const [roundDescriptions, setRoundDescriptions] = useState<
		Record<Round, string>
	>({
		0: "Warm-up round. Type freely to familiarize yourself with the keyboard. No score recorded.",
		1: "Type the code snippet exactly as shown, including all spaces and indentation.",
		2: "The code has bugs. Type the corrected version exactly as it should be.",
		3: "Memorize the words for 30 seconds, then type them from memory.",
	});
	const [roundStates, setRoundStates] = useState<Record<Round, RoundState>>({
		0: {
			wpm: 0,
			accuracy: 0,
			timeRemaining: 15 * 60 * 1000,
			typedText: "",
			originalText: "",
			showIntro: true,
			isCompleted: false,
		},
		1: {
			wpm: 0,
			accuracy: 0,
			timeRemaining: 15 * 60 * 1000,
			typedText: "",
			originalText: "",
			showIntro: true,
			isCompleted: false,
		},
		2: {
			wpm: 0,
			accuracy: 0,
			timeRemaining: 15 * 60 * 1000,
			typedText: "",
			originalText: "",
			showIntro: true,
			isCompleted: false,
		},
		3: {
			wpm: 0,
			accuracy: 0,
			timeRemaining: 15 * 60 * 1000,
			typedText: "",
			originalText: "",
			showIntro: true,
			memoryPhase: "typing",
			isCompleted: false,
		},
	});

	const [user] = useState<{ id: string; name: string; prn: string } | null>(
		() => {
			if (typeof window === "undefined") return null;
			try {
				const userData = localStorage.getItem("user");
				return userData ? JSON.parse(userData) : null;
			} catch {
				return null;
			}
		}
	);

	// Fetch server time and sync competition state
	const syncServerTime = async () => {
		try {
			const res = await fetch("/api/time");
			if (!res.ok) throw new Error("Failed to fetch server time");
			const data: ServerTimeResponse = await res.json();

			setCompetitionState({
				active: data.competitionActive,
				beforeStart: data.beforeStart,
				afterEnd: data.afterEnd,
				message: data.message || "",
			});

			// Sync current round with server - only update if it's actually a different round
			if (
				data.competitionActive &&
				data.currentRound !== lastSyncedRoundRef.current
			) {
				const newRound = data.currentRound as Round;
				lastSyncedRoundRef.current = newRound;
				setCurrentRound(newRound);
				fetchRoundAsset(newRound);
				setRoundStates((prev) => ({
					...prev,
					[newRound]: { ...prev[newRound], showIntro: true },
				}));
			}

			// Update server time remaining
			setServerTimeRemaining(data.timeRemainingInRound);
		} catch (error) {
			console.error("Failed to sync server time:", error);
		}
	};

	// Fetch game configuration
	const fetchGameConfig = async () => {
		try {
			const res = await fetch("/api/admin/config");
			if (!res.ok) throw new Error("Failed to fetch config");
			const config: GameConfig = await res.json();

			setGameConfig(config);

			const durations: Record<Round, number> = {
				0: 15 * 60 * 1000,
				1: 15 * 60 * 1000,
				2: 15 * 60 * 1000,
				3: 15 * 60 * 1000,
			};
			const names: Record<Round, string> = {
				0: "Boot-Up",
				1: "Code Typing",
				2: "Error Fixing",
				3: "Memory Typing",
			};
			const descriptions: Record<Round, string> = {
				0: "Warm-up round. Type freely to familiarize yourself with the keyboard. No score recorded.",
				1: "Type the code snippet exactly as shown, including all spaces and indentation.",
				2: "The code has bugs. Type the corrected version exactly as it should be.",
				3: "Memorize the words for 30 seconds, then type them from memory.",
			};

			config.roundConfigs.forEach((roundConfig: RoundConfig) => {
				if (roundConfig.roundNumber >= 0 && roundConfig.roundNumber <= 3) {
					const roundNum = roundConfig.roundNumber as Round;
					durations[roundNum] = roundConfig.durationMs;
					names[roundNum] = roundConfig.roundName;
					descriptions[roundNum] = roundConfig.description;
				}
			});

			setRoundDurations(durations);
			setRoundNames(names);
			setRoundDescriptions(descriptions);
			setMemoryOrderMatters(config.memoryOrderMatters || false);
			setErrorFixingIgnoreWhitespace(config.errorFixingIgnoreWhitespace || false);
		} catch (error) {
			console.error("Failed to fetch game config:", error);
		}
	};

	useEffect(() => {
		fetchGameConfig();
		syncServerTime();

		// Sync server time frequently
		const interval = setInterval(syncServerTime, 1000);
		return () => clearInterval(interval);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const fetchRoundAsset = async (round: Round) => {
		try {
			const assetType =
				round === 0
					? "boot"
					: round === 1
						? "code"
						: round === 2
							? "error"
							: "memory";
			const res = await fetch(`/api/competition/assets?type=${assetType}`);
			const data = await res.json();

			// For round 2, we need both correct code and buggy code
			if (round === 2) {
				const errorCodeRes = await fetch(`/api/competition/assets?type=errorCode`);
				const errorCodeData = await errorCodeRes.json();

				setRoundStates((prev) => ({
					...prev,
					[round]: {
						...prev[round],
						originalText: Array.isArray(errorCodeData.asset)
							? errorCodeData.asset.join("\n")
							: errorCodeData.asset,
						correctText: Array.isArray(data.asset)
							? data.asset.join("\n")
							: data.asset,
					},
				}));
			} else {
				setRoundStates((prev) => ({
					...prev,
					[round]: {
						...prev[round],
						originalText: Array.isArray(data.asset)
							? data.asset.join("\n")
							: data.asset,
					},
				}));
			}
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

	// Memory round: Switch based on server-synced time remaining
	useEffect(() => {
		if (currentRound === 3 && !roundStates[3].showIntro) {
			const roundDuration = roundDurations[3];
			const elapsedTime = roundDuration - serverTimeRemaining;
			const memorizePhaseEndTime = 30000; // 30 seconds

			// Switch to memorizing at start of round
			if (
				elapsedTime < memorizePhaseEndTime &&
				roundStates[3].memoryPhase !== "memorizing"
			) {
				setRoundStates((prev) => ({
					...prev,
					3: { ...prev[3], memoryPhase: "memorizing" },
				}));
			}

			// Switch to typing after 30 seconds have elapsed
			if (
				elapsedTime >= memorizePhaseEndTime &&
				roundStates[3].memoryPhase !== "typing"
			) {
				setRoundStates((prev) => ({
					...prev,
					3: { ...prev[3], memoryPhase: "typing" },
				}));
			}
		}
	}, [currentRound, serverTimeRemaining, roundStates, roundDurations]);

	const updateRoundMetrics = (round: Round, timeRemaining: number) => {
		setRoundStates((prev) => {
			const newState = {
				...prev,
				[round]: { ...prev[round], timeRemaining },
			};

			// For memory round, update phase based on elapsed time
			if (round === 3 && !prev[3].showIntro) {
				const roundDuration = roundDurations[3];
				const elapsedTime = roundDuration - timeRemaining;
				const memorizePhaseEndTime = 30000; // 30 seconds

				if (elapsedTime < memorizePhaseEndTime) {
					newState[3] = { ...newState[3], memoryPhase: "memorizing" };
				} else {
					newState[3] = { ...newState[3], memoryPhase: "typing" };
				}
			}

			return newState;
		});
	};

	const handleTypingChange = (
		typedTextOrCode: string,
		wpmOrMetrics: number | { wpm: number; accuracy: number; timeElapsed: number },
		accuracy?: number
	) => {
		// Handle CodeEditor callback (Round 2)
		if (typeof wpmOrMetrics === 'object') {
			setRoundStates((prev) => ({
				...prev,
				[currentRound]: {
					...prev[currentRound],
					typedText: typedTextOrCode,
					wpm: wpmOrMetrics.wpm,
					accuracy: wpmOrMetrics.accuracy,
				},
			}));
		} else {
			// Handle MonkeytypeTyping callback (Rounds 0, 1)
			setRoundStates((prev) => ({
				...prev,
				[currentRound]: {
					...prev[currentRound],
					typedText: typedTextOrCode,
					wpm: wpmOrMetrics,
					accuracy: accuracy || 0,
				},
			}));
		}
	};

	const handleMemoryTypingChange = (
		correctWords: number,
		totalAttempts: number,
		accuracy: number,
		wpm: number
	) => {
		setRoundStates((prev) => ({
			...prev,
			[currentRound]: {
				...prev[currentRound],
				typedText: `${correctWords}/${totalAttempts}`,
				wpm,
				accuracy,
			},
		}));
	};

	const handleTypingComplete = async () => {
		const state = roundStates[currentRound];

		// Allow Round 0 (warmup) to be retried - don't lock it
		if (currentRound === 0) {
			// Reset for another attempt
			setRoundStates((prev) => ({
				...prev,
				[currentRound]: {
					...prev[currentRound],
					typedText: "",
					wpm: 0,
					accuracy: 0,
				},
			}));
			return;
		}

		// Prevent multiple submissions for other rounds
		if (state.isCompleted) return;

		// Mark as completed
		setRoundStates((prev) => ({
			...prev,
			[currentRound]: {
				...prev[currentRound],
				isCompleted: true,
				submittedAt: Date.now(),
			},
		}));

		// Submit to server (skip round 0 as it's warmup)
		if (currentRound > 0) {
			try {
				const response = await fetch("/api/competition/submit", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						round: currentRound,
						wpm: state.wpm,
						accuracy: state.accuracy,
						timeTaken: roundDurations[currentRound] - state.timeRemaining,
						roundDuration: roundDurations[currentRound],
					}),
				});

				if (!response.ok) {
					throw new Error("Submission failed");
				}
			} catch (error) {
				console.error("Failed to submit score:", error);
				// Optionally show error to user
			}
		}
	};

	const handleRoundComplete = async (round: Round) => {
		const state = roundStates[round];

		// Mark timer as expired to trigger forced completion in components
		setRoundStates((prev) => ({
			...prev,
			[round]: {
				...prev[round],
				timerExpired: true,
			},
		}));

		// Submit if not already completed (for when timer runs out)
		if (!state.isCompleted && round > 0) {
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

	// Competition state guards
	if (competitionState.beforeStart) {
		return (
			<div className="min-h-screen bg-background flex items-center justify-center p-4">
				<Card className="max-w-md w-full">
					<CardContent className="p-6 space-y-4 text-center">
						<H1>Competition Not Started</H1>
						<P className="text-muted-foreground">
							The competition hasn&apos;t started yet. Please wait until the
							scheduled start time.
						</P>
						{competitionState.message && (
							<Muted className="text-sm">{competitionState.message}</Muted>
						)}
						<Button
							onClick={() => router.push("/leaderboard")}
							className="w-full"
						>
							View Leaderboard
						</Button>
					</CardContent>
				</Card>
			</div>
		);
	}

	if (competitionState.afterEnd) {
		return (
			<div className="min-h-screen bg-background flex items-center justify-center p-4">
				<Card className="max-w-md w-full">
					<CardContent className="p-6 space-y-4 text-center">
						<H1>Competition Ended</H1>
						<P className="text-muted-foreground">
							The competition has ended. Thank you for participating!
						</P>
						{competitionState.message && (
							<Muted className="text-sm">{competitionState.message}</Muted>
						)}
						<Button
							onClick={() => router.push("/leaderboard")}
							className="w-full"
						>
							View Final Leaderboard
						</Button>
					</CardContent>
				</Card>
			</div>
		);
	}

	const state = roundStates[currentRound];

	return (
		<div className="min-h-screen bg-background">
			<Dialog
				open={state.showIntro}
				onOpenChange={() =>
					setRoundStates((prev) => ({
						...prev,
						[currentRound]: { ...prev[currentRound], showIntro: false },
					}))
				}
			>
				<DialogContent>
					<DialogHeader>
						<div className="flex items-center gap-2">
							<DialogTitle>
								Round {currentRound}: {roundNames[currentRound]}
							</DialogTitle>
							<Badge variant="outline">Round {currentRound + 1}/4</Badge>
						</div>
					</DialogHeader>
					<div className="space-y-4">
						<P>{roundDescriptions[currentRound]}</P>
						<Separator />
						<div className="bg-muted-background p-4 rounded-lg space-y-2">
							<div className="flex justify-between items-center">
								<Muted>Duration</Muted>
								<Badge>{roundDurations[currentRound] / 60000} minutes</Badge>
							</div>
							{currentRound > 0 && gameConfig && (
								<div className="space-y-1">
									<Muted className="text-xs">
										Score calculated automatically based on WPM (
										{gameConfig.roundConfigs[currentRound]?.scoringFormula
											.wpmWeight * 100}
										%) and accuracy (
										{gameConfig.roundConfigs[currentRound]?.scoringFormula
											.accuracyWeight * 100}
										%)
									</Muted>
									{gameConfig.roundConfigs[currentRound]?.scoringFormula
										.speedBonusMax > 0 && (
											<Muted className="text-xs">
												Speed bonus: up to{" "}
												{
													gameConfig.roundConfigs[currentRound]?.scoringFormula
														.speedBonusMax
												}
												% for completing early
											</Muted>
										)}
								</div>
							)}
						</div>
						<Button
							onClick={() =>
								setRoundStates((prev) => ({
									...prev,
									[currentRound]: { ...prev[currentRound], showIntro: false },
								}))
							}
							className="w-full"
						>
							Start Round {currentRound}
						</Button>
					</div>
				</DialogContent>
			</Dialog>

			<div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
				<div className="flex justify-between items-center">
					<div className="flex items-center gap-3">
						<H1>
							Round {currentRound}: {roundNames[currentRound]}
						</H1>
						<Badge variant="outline">Round {currentRound + 1}/4</Badge>
					</div>
					<div className="flex items-center gap-2">
						<Muted>{user.name}</Muted>
						<Badge variant="outline">{user.prn}</Badge>
					</div>
				</div>
				{/* Competition Info */}
				{gameConfig && (
					<Card>
						<CardContent className="p-4">
							<div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
								<div>
									<Muted>Started</Muted>
									<P className="font-semibold text-xs mt-1">
										{new Date(
											gameConfig.competitionStartTime
										).toLocaleTimeString()}
									</P>
								</div>
								<div>
									<Muted>Ends</Muted>
									<P className="font-semibold text-xs mt-1">
										{new Date(
											gameConfig.competitionEndTime
										).toLocaleTimeString()}
									</P>
								</div>
								<div>
									<Muted>Current Round</Muted>
									<P className="font-semibold text-xs mt-1">
										{currentRound + 1} of {gameConfig.roundConfigs.length}
									</P>
								</div>
								<div>
									<Muted>Round Duration</Muted>
									<P className="font-semibold text-xs mt-1">
										{roundDurations[currentRound] / 60000} minutes
									</P>
								</div>
							</div>
						</CardContent>
					</Card>
				)}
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
							<p className="text-2xl font-mono font-semibold">
								{Math.round(state.wpm)}
							</p>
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
							<p className="text-2xl font-mono font-semibold">
								{Math.round(state.accuracy)}%
							</p>
							<Progress value={state.accuracy} className="h-1" />
						</CardContent>
					</Card>
				</div>
				{/* Timer with Progress */}
				<Card>
					<CardContent className="p-4">
						<RoundTimer
							key={`timer-${currentRound}-${roundDurations[currentRound]}`}
							serverTimeRemaining={serverTimeRemaining}
							durationMs={roundDurations[currentRound]}
							onTimeUpdate={(remaining) =>
								updateRoundMetrics(currentRound, remaining)
							}
							onComplete={() => handleRoundComplete(currentRound)}
						/>
					</CardContent>
				</Card>
				{(currentRound === 0 || currentRound === 1) &&
					state.originalText && (
						<>
							{state.isCompleted && currentRound === 1 && (
								<Card>
									<CardContent className="p-4">
										<div className="flex items-center justify-between">
											<div className="flex items-center gap-2">
												<Badge
													variant="outline"
													className="bg-green-50 border-green-600 text-green-700 dark:bg-green-950 dark:text-green-400"
												>
													<svg
														className="w-4 h-4 mr-1"
														fill="none"
														stroke="currentColor"
														viewBox="0 0 24 24"
													>
														<path
															strokeLinecap="round"
															strokeLinejoin="round"
															strokeWidth={2}
															d="M5 13l4 4L19 7"
														/>
													</svg>
													Round Completed
												</Badge>
												<Muted className="text-sm">
													Your score has been submitted
												</Muted>
											</div>
											<Muted className="text-xs">
												Waiting for round to end...
											</Muted>
										</div>
									</CardContent>
								</Card>
							)}
							<MonkeytypeTyping
								text={state.originalText.replace("-", "\u2011")}
								onTypingChange={handleTypingChange}
								onComplete={handleTypingComplete}
								disabled={!competitionState.active || (currentRound === 1 && state.isCompleted)}
							/>
						</>
					)}
				{currentRound === 2 && state.originalText && state.correctText && (
					<>
						{state.isCompleted && (
							<Card>
								<CardContent className="p-4">
									<div className="flex items-center justify-between">
										<div className="flex items-center gap-2">
											<Badge
												variant="outline"
												className="bg-green-50 border-green-600 text-green-700 dark:bg-green-950 dark:text-green-400"
											>
												<svg
													className="w-4 h-4 mr-1"
													fill="none"
													stroke="currentColor"
													viewBox="0 0 24 24"
												>
													<path
														strokeLinecap="round"
														strokeLinejoin="round"
														strokeWidth={2}
														d="M5 13l4 4L19 7"
													/>
												</svg>
												Round Completed
											</Badge>
											<Muted className="text-sm">
												Your score has been submitted
											</Muted>
										</div>
										<Muted className="text-xs">
											Waiting for round to end...
										</Muted>
									</div>
								</CardContent>
							</Card>
						)}
						<Card>
							<CardContent className="p-4 space-y-2">
								<div className="flex items-center justify-between">
									<Muted className="text-sm font-semibold">Error Fixing Challenge</Muted>
									<Badge variant="outline" className="text-xs">
										Fix the code on the right to match the left
									</Badge>
								</div>
							</CardContent>
						</Card>
						<SplitView
							left={
								<div className="space-y-2">
									<div className="flex items-center justify-between mb-4">
										<Muted className="text-sm font-semibold">Correct Code</Muted>
										<Badge variant="outline" className="bg-green-50 text-green-700 border-green-600 dark:bg-green-950 dark:text-green-400">
											Reference
										</Badge>
									</div>
									<pre className="font-mono text-sm whitespace-pre-wrap break-all select-none">
										{state.correctText}
									</pre>
								</div>
							}
							right={
								<div className="space-y-2">
									<div className="flex items-center justify-between mb-4">
										<Muted className="text-sm font-semibold">Fix This Code</Muted>
										<Badge variant="outline" className="bg-red-50 text-red-700 border-red-600 dark:bg-red-950 dark:text-red-400">
											Has Errors
										</Badge>
									</div>
									<CodeEditor
										initialCode={state.originalText}
										targetCode={state.correctText}
										onCodeChange={handleTypingChange}
										onComplete={handleTypingComplete}
										onManualSubmit={handleTypingComplete}
										disabled={!competitionState.active || state.isCompleted}
										ignoreWhitespace={errorFixingIgnoreWhitespace}
									/>
								</div>
							}
						/>
					</>
				)}
				{currentRound === 3 && (
					<div className="space-y-6">
						{state.memoryPhase === "memorizing" && (
							<Card>
								<CardContent className="p-8">
									<div className="flex justify-between items-center mb-6">
										<P className="text-center">
											Memorize these words (30 seconds)
										</P>
										<Button
											variant="outline"
											size="sm"
											onClick={() =>
												setRoundStates((prev) => ({
													...prev,
													3: { ...prev[3], memoryPhase: "typing" },
												}))
											}
										>
											Skip to Typing
										</Button>
									</div>
									<div className="grid grid-cols-4 md:grid-cols-6 gap-4 select-none">
										{state.originalText.split("\n").map((word, idx) => (
											<div
												key={idx}
												className="bg-muted-background p-4 rounded-lg text-center font-semibold pointer-events-none"
											>
												{word}
											</div>
										))}
									</div>
								</CardContent>
							</Card>
						)}
						{state.memoryPhase === "typing" && state.originalText && (
							<>
								{state.isCompleted && (
									<Card>
										<CardContent className="p-4">
											<div className="flex items-center justify-between">
												<div className="flex items-center gap-2">
													<Badge
														variant="outline"
														className="bg-green-50 border-green-600 text-green-700 dark:bg-green-950 dark:text-green-400"
													>
														<svg
															className="w-4 h-4 mr-1"
															fill="none"
															stroke="currentColor"
															viewBox="0 0 24 24"
														>
															<path
																strokeLinecap="round"
																strokeLinejoin="round"
																strokeWidth={2}
																d="M5 13l4 4L19 7"
															/>
														</svg>
														All Words Found!
													</Badge>
													<Muted className="text-sm">
														Your score has been submitted
													</Muted>
												</div>
												<Muted className="text-xs">
													Waiting for round to end...
												</Muted>
											</div>
										</CardContent>
									</Card>
								)}
								<MemoryType
									wordList={state.originalText.split("\n")}
									onTypingChange={handleMemoryTypingChange}
									onComplete={handleTypingComplete}
									disabled={!competitionState.active || state.isCompleted}
									orderMatters={memoryOrderMatters}
									forceComplete={state.timerExpired}
								/>
							</>
						)}
					</div>
				)}
			</div>
		</div>
	);
}
