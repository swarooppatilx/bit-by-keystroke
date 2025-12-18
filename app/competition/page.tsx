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
	isWaitingPhase?: boolean;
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
	timeTaken?: number;
	submissionStatus?: "idle" | "submitting" | "success" | "error";
}

export default function CompetitionPage() {
	const router = useRouter();
	const [currentRound, setCurrentRound] = useState<Round>(0);
	const [serverTimeRemaining, setServerTimeRemaining] = useState(0);
	const [localTimeRemaining, setLocalTimeRemaining] = useState(0);
	const [serverUnixTime, setServerUnixTime] = useState(0);
	const [isWaitingPhase, setIsWaitingPhase] = useState(false);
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
	const [errorFixingIgnoreWhitespace, setErrorFixingIgnoreWhitespace] =
		useState(false);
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
			setLocalTimeRemaining(data.timeRemainingInRound);
			setServerUnixTime(data.unix);

			// Handle waiting phase transitions - auto-show/hide intro dialog
			const wasWaitingPhase = isWaitingPhase;
			const nowWaitingPhase = data.isWaitingPhase || false;
			setIsWaitingPhase(nowWaitingPhase);

			// Automatically show intro when waiting phase starts
			if (!wasWaitingPhase && nowWaitingPhase) {
				// Refresh game config to get latest instructions
				fetchGameConfig();
				setRoundStates((prev) => ({
					...prev,
					[currentRound]: { ...prev[currentRound], showIntro: true },
				}));
			}

			// Automatically close intro when waiting phase ends
			if (wasWaitingPhase && !nowWaitingPhase) {
				setRoundStates((prev) => ({
					...prev,
					[currentRound]: { ...prev[currentRound], showIntro: false },
				}));
			}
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
			setErrorFixingIgnoreWhitespace(
				config.errorFixingIgnoreWhitespace || false
			);
		} catch (error) {
			console.error("Failed to fetch game config:", error);
		}
	};

	useEffect(() => {
		fetchGameConfig();
		syncServerTime();

		// Sync server time every 10 seconds
		const interval = setInterval(syncServerTime, 10000);
		return () => clearInterval(interval);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// Local countdown timer for smooth UI updates
	useEffect(() => {
		const interval = setInterval(() => {
			setLocalTimeRemaining((prev) => {
				const newTime = Math.max(0, prev - 1000);

				// Automatically end waiting phase when countdown reaches 0
				if (isWaitingPhase && prev > 0 && newTime === 0) {
					setIsWaitingPhase(false);
					setRoundStates((prevStates) => ({
						...prevStates,
						[currentRound]: { ...prevStates[currentRound], showIntro: false },
					}));
				}

				return newTime;
			});
		}, 1000);
		return () => clearInterval(interval);
	}, [isWaitingPhase, currentRound]);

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
				const errorCodeRes = await fetch(
					`/api/competition/assets?type=errorCode`
				);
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
		wpmOrMetrics:
			| number
			| { wpm: number; accuracy: number; timeElapsed: number },
		accuracy?: number
	) => {
		// Handle CodeEditor callback (Round 2)
		if (typeof wpmOrMetrics === "object") {
			setRoundStates((prev) => ({
				...prev,
				[currentRound]: {
					...prev[currentRound],
					typedText: typedTextOrCode,
					wpm: wpmOrMetrics.wpm,
					accuracy: wpmOrMetrics.accuracy,
					timeTaken: wpmOrMetrics.timeElapsed,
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

		// For Round 0 (warmup), just mark as completed but don't reset
		// User can use refresh button to try again
		if (currentRound === 0) {
			setRoundStates((prev) => ({
				...prev,
				[currentRound]: {
					...prev[currentRound],
					isCompleted: true,
				},
			}));
			return;
		}

		// Prevent multiple submissions for other rounds
		if (state.isCompleted || state.submissionStatus === "submitting") return;

		// Mark as submitting
		setRoundStates((prev) => ({
			...prev,
			[currentRound]: {
				...prev[currentRound],
				submissionStatus: "submitting",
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

				// Mark as completed only after successful submission
				setRoundStates((prev) => ({
					...prev,
					[currentRound]: {
						...prev[currentRound],
						isCompleted: true,
						submittedAt: Date.now(),
						submissionStatus: "success",
					},
				}));
			} catch (error) {
				console.error("Failed to submit score:", error);
				// Mark as error so user can retry
				setRoundStates((prev) => ({
					...prev,
					[currentRound]: {
						...prev[currentRound],
						submissionStatus: "error",
					},
				}));
			}
		}
	};

	const handleRefreshRound0 = async () => {
		// Fetch a new random boot text
		try {
			const res = await fetch("/api/competition/assets?type=boot");
			const data = await res.json();

			setRoundStates((prev) => ({
				...prev,
				0: {
					...prev[0],
					typedText: "",
					wpm: 0,
					accuracy: 0,
					isCompleted: false,
					originalText: Array.isArray(data.asset)
						? data.asset.join("\n")
						: data.asset,
				},
			}));
		} catch (error) {
			console.error("Failed to fetch new boot text:", error);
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

		// Submit if not already completed or submitting (for when timer runs out)
		if (
			!state.isCompleted &&
			state.submissionStatus !== "submitting" &&
			round > 0
		) {
			try {
				const response = await fetch("/api/competition/submit", {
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
				if (response.ok) {
					setRoundStates((prev) => ({
						...prev,
						[round]: {
							...prev[round],
							isCompleted: true,
							submissionStatus: "success",
						},
					}));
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
				onOpenChange={(open) => {
					// Only allow closing if not in waiting phase
					if (!isWaitingPhase && !open) {
						setRoundStates((prev) => ({
							...prev,
							[currentRound]: { ...prev[currentRound], showIntro: false },
						}));
					}
				}}
			>
				<DialogContent>
					<DialogHeader>
						<div className="flex items-center gap-2">
							<DialogTitle>
								Round {currentRound}: {roundNames[currentRound]}
							</DialogTitle>
							<Badge variant="outline">Round {currentRound + 1}/4</Badge>
							{isWaitingPhase && (
								<Badge
									variant="outline"
									className="bg-blue-50 border-blue-600 text-blue-700 dark:bg-blue-950 dark:text-blue-400"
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
											d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
										/>
									</svg>
									{Math.ceil(localTimeRemaining / 1000)}s
								</Badge>
							)}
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
						{isWaitingPhase ? (
							<div className="text-center space-y-2">
								<P className="text-sm text-muted-foreground">
									Please read the instructions carefully.
								</P>
								<P className="text-sm font-semibold">
									Round will start automatically in{" "}
									{Math.ceil(localTimeRemaining / 1000)} seconds
								</P>
							</div>
						) : (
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
						)}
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
				{!isWaitingPhase && (
					<>
						<div className="grid grid-cols-2 gap-4">
							<Card>
								<CardContent className="p-4 space-y-1">
									<div className="flex justify-between items-center">
										<Muted>{currentRound === 2 ? "Time Taken" : "WPM"}</Muted>
										{currentRound === 2 ? (
											<Badge variant="outline">seconds</Badge>
										) : (
											<Badge variant={state.wpm > 40 ? "outline" : "default"}>
												{state.wpm > 40 ? "Good" : "Keep going"}
											</Badge>
										)}
									</div>
									<p className="text-2xl font-mono font-semibold">
										{currentRound === 2
											? Math.round(state.timeTaken || 0)
											: Math.round(state.wpm)}
									</p>
								</CardContent>
							</Card>
							<Card>
								<CardContent className="p-4 space-y-1">
									<div className="flex justify-between items-center">
										<Muted>Accuracy</Muted>
										<Badge
											variant={state.accuracy > 90 ? "outline" : "default"}
										>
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
										key={`monkeytype-${currentRound}-${state.originalText.slice(
											0,
											20
										)}`}
										text={state.originalText.replace("-", "\u2011")}
										onTypingChange={handleTypingChange}
										onComplete={handleTypingComplete}
										disabled={
											!competitionState.active ||
											(currentRound === 1 && state.isCompleted)
										}
									/>
									{currentRound === 0 && (
										<Card>
											<CardContent className="p-4">
												<div className="flex items-center justify-between">
													<Muted className="text-sm">
														Warmup round - practice as many times as you like
													</Muted>
													<Button
														onClick={handleRefreshRound0}
														variant="outline"
														size="sm"
														disabled={!competitionState.active}
													>
														<svg
															className="w-4 h-4 mr-2"
															fill="none"
															stroke="currentColor"
															viewBox="0 0 24 24"
														>
															<path
																strokeLinecap="round"
																strokeLinejoin="round"
																strokeWidth={2}
																d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
															/>
														</svg>
														Try Another Paragraph
													</Button>
												</div>
											</CardContent>
										</Card>
									)}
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
											<Muted className="text-sm font-semibold">
												Error Fixing Challenge
											</Muted>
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
												<Muted className="text-sm font-semibold">
													Correct Code
												</Muted>
												<Badge
													variant="outline"
													className="bg-green-50 text-green-700 border-green-600 dark:bg-green-950 dark:text-green-400"
												>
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
												<Muted className="text-sm font-semibold">
													Fix This Code
												</Muted>
												<Badge
													variant="outline"
													className="bg-red-50 text-red-700 border-red-600 dark:bg-red-950 dark:text-red-400"
												>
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
								{state.originalText && (
									<>
										{state.isCompleted && state.memoryPhase === "typing" && (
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
										<div
											style={{
												display:
													state.memoryPhase === "typing" ? "block" : "none",
											}}
										>
											<MemoryType
												key="memory-type-round-3"
												wordList={state.originalText.split("\n")}
												onTypingChange={handleMemoryTypingChange}
												onComplete={handleTypingComplete}
												disabled={
													state.memoryPhase === "memorizing" ||
													!competitionState.active ||
													state.isCompleted
												}
												orderMatters={memoryOrderMatters}
												forceComplete={state.timerExpired}
												serverTime={serverUnixTime}
											/>
										</div>
									</>
								)}
							</div>
						)}
					</>
				)}
			</div>
		</div>
	);
}
