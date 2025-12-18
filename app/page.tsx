"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { H2, H3, P, Muted } from "@/components/ui/typography";
import { ServerTimer } from "@/components/ServerTimer";
import { LoadingScreen, Spinner } from "@/components/ui/spinner";
import Logo from "@/components/ui/Logo";
import AcmLogo from "@/components/ui/AcmLogo";
import { GameConfig } from "@/models/Admin";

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

export default function Home() {
	const router = useRouter();
	const [mounted, setMounted] = useState(false);
	const [timeUntilStart, setTimeUntilStart] = useState<string>("--:--:--");
	const [showRulebook, setShowRulebook] = useState(false);
	const [canStartCompetition, setCanStartCompetition] = useState(false);
	const [competitionState, setCompetitionState] = useState<{
		active: boolean;
		beforeStart: boolean;
		afterEnd: boolean;
		startTime: number;
		endTime: number;
	}>({
		active: false,
		beforeStart: true,
		afterEnd: false,
		startTime: 0,
		endTime: 0,
	});
	const [gameConfig, setGameConfig] = useState<GameConfig | null>(null);
	const [user, setUser] = useState<{
		id: string;
		name: string;
		prn: string;
	} | null>(null);

	// Fetch game configuration
	const fetchGameConfig = async () => {
		try {
			const res = await fetch("/api/admin/config");
			if (!res.ok) throw new Error("Failed to fetch config");
			const config: GameConfig = await res.json();
			setGameConfig(config);
		} catch (error) {
			console.error("Failed to fetch game config:", error);
		}
	};

	// Sync with server time
	const syncServerTime = async () => {
		try {
			const res = await fetch("/api/time");
			if (!res.ok) throw new Error("Failed to fetch server time");
			const data: ServerTimeResponse = await res.json();

			setCompetitionState({
				active: data.competitionActive,
				beforeStart: data.beforeStart,
				afterEnd: data.afterEnd,
				startTime: data.competitionStartTime,
				endTime: data.competitionEndTime,
			});

			setCanStartCompetition(data.competitionActive);
		} catch (error) {
			console.error("Failed to sync server time:", error);
		}
	};

	useEffect(() => {
		// Load user from localStorage after mount to avoid hydration mismatch
		setMounted(true);

		try {
			const userData = localStorage.getItem("user");
			if (userData) {
				setUser(JSON.parse(userData));
			} else {
				router.push("/login");
				return;
			}
		} catch {
			router.push("/login");
			return;
		}

		// Show rulebook after user is loaded
		setShowRulebook(true);
	}, [router]);

	useEffect(() => {
		// Only fetch config and sync time after user is loaded
		if (!user) return;

		fetchGameConfig();
		syncServerTime();

		// Poll server time every second
		const interval = setInterval(syncServerTime, 10000);
		return () => clearInterval(interval);
	}, [user]);

	const handleTimeUpdate = (serverTime: number) => {
		if (competitionState.beforeStart && competitionState.startTime > 0) {
			// Calculate time remaining until competition starts
			const timeRemaining = competitionState.startTime - serverTime;

			if (timeRemaining <= 0) {
				setTimeUntilStart("Starting now...");
			} else {
				const hours = Math.floor(timeRemaining / (1000 * 60 * 60));
				const minutes = Math.floor(
					(timeRemaining % (1000 * 60 * 60)) / (1000 * 60)
				);
				const seconds = Math.floor((timeRemaining % (1000 * 60)) / 1000);

				if (hours > 0) {
					setTimeUntilStart(
						`${String(hours).padStart(2, "0")}:${String(minutes).padStart(
							2,
							"0"
						)}:${String(seconds).padStart(2, "0")}`
					);
				} else {
					setTimeUntilStart(
						`${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
							2,
							"0"
						)}`
					);
				}
			}
		} else if (competitionState.active) {
			setTimeUntilStart("Competition is Live!");
		} else if (competitionState.afterEnd) {
			setTimeUntilStart("Competition Ended");
		}
	};

	const handleStartCompetition = () => {
		if (canStartCompetition) {
			router.push("/competition");
		}
	};

	const handleLogout = async () => {
		await fetch("/api/auth/logout", { method: "POST" });
		localStorage.removeItem("user");
		router.push("/login");
	};

	// Prevent hydration mismatch by not rendering until mounted
	if (!mounted) {
		return <LoadingScreen />;
	}

	const getRulebookContent = () => {
		if (!gameConfig) {
			return [
				{
					title: "Loading...",
					content: "Please wait while we load the competition rules.",
				},
			];
		}

		const rounds = gameConfig.roundConfigs;
		return [
			{
				title: "Overview",
				content:
					"Bit-by-Keystroke is a four-round typing competition designed to test your speed, accuracy, memory, and debugging skills. Each round has unique challenges and scoring mechanisms.",
			},
			{
				title: `Round 0: ${rounds[0]?.roundName || "Boot-Up"} (${
					rounds[0]?.durationMs / 60000 || 15
				} minutes)`,
				content:
					"This is your warm-up round. Type freely to familiarize yourself with the interface and keyboard synchronization. No score is recorded, but metrics are displayed for your reference.",
			},
			{
				title: `Round 1: ${rounds[1]?.roundName || "Code Typing"} (${
					rounds[1]?.durationMs / 60000 || 15
				} minutes)`,
				content: `You will be presented with a code snippet. Type it exactly as shown, including all whitespace, indentation, and special characters. Your score is based on words per minute (WPM: ${
					rounds[1]?.scoringFormula.wpmWeight * 100 || 30
				}%) and accuracy (${
					rounds[1]?.scoringFormula.accuracyWeight * 100 || 70
				}%). Time remaining provides a 0-${
					rounds[1]?.scoringFormula.speedBonusMax || 5
				}% bonus.`,
			},
			{
				title: `Round 2: ${rounds[2]?.roundName || "Error Fixing"} (${
					rounds[2]?.durationMs / 60000 || 15
				} minutes)`,
				content: `A buggy code snippet is displayed. You must type the corrected version exactly. Accuracy is heavily weighted (${
					rounds[2]?.scoringFormula.accuracyWeight * 100 || 80
				}%). Speed has a minor impact (${
					rounds[2]?.scoringFormula.wpmWeight * 100 || 20
				}%). Time remaining provides a 0-${
					rounds[2]?.scoringFormula.speedBonusMax || 10
				}% bonus.`,
			},
			{
				title: `Round 3: ${rounds[3]?.roundName || "Memory Typing"} (${
					rounds[3]?.durationMs / 60000 || 15
				} minutes total)`,
				content: `Phase A (30s): Memorize the displayed words. Phase B (${
					(rounds[3]?.durationMs - 30000) / 60000 || 14.5
				}m): Type the words you remember. Score is based on: correct words recalled (50%), accuracy (${
					rounds[3]?.scoringFormula.accuracyWeight * 100 || 50
				}%), and typing speed (${
					rounds[3]?.scoringFormula.wpmWeight * 100 || 50
				}%).`,
			},
			{
				title: "Scoring & Leaderboard",
				content:
					"Your final score is the sum of Rounds 1, 2, and 3. Results are displayed on a global leaderboard ranked by total score. Higher WPM and accuracy result in higher scores.",
			},
			{
				title: "Important Rules",
				content:
					"1. All timing is server-synchronized to prevent cheating.\n 2. Switching tabs or minimizing the window may disqualify you.\n 3. You cannot pause or resume a round once started.\n 4. Copy-paste is disabled.\n 5. Network disconnections will result in automatic submission of your current progress.",
			},
		];
	};

	return (
		<div className="min-h-screen bg-background">
			<Dialog open={showRulebook} onOpenChange={setShowRulebook}>
				<DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
					<DialogHeader>
						<DialogTitle>Rulebook & Guidelines</DialogTitle>
					</DialogHeader>
					<div className="space-y-6 pr-4">
						{getRulebookContent().map((section, idx) => (
							<div key={idx} className="space-y-2">
								<H3>{section.title}</H3>
								{section.content.split("\n").map((content, contentIdx) => (
									<P className="text-muted-foreground" key={contentIdx}>
										{content}
									</P>
								))}
							</div>
						))}
						<div className="pt-4 border-t">
							<Button onClick={() => setShowRulebook(false)} className="w-full">
								I Understand, Let&apos;s Begin
							</Button>
						</div>
					</div>
				</DialogContent>
			</Dialog>

			<div className="fixed top-6 left-6 z-40">
				<AcmLogo />
			</div>

			<div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
				{/* Header */}
				<div className="flex justify-between items-center">
					<Logo />
					<div className="flex gap-4 items-center">
						<ServerTimer onTimeUpdate={handleTimeUpdate} />
						<Button variant="outline" onClick={handleLogout}>
							Logout
						</Button>
					</div>
				</div>

				{/* Welcome Card */}
				{user && (
					<Card>
						<CardContent className="pt-6">
							<P>
								Welcome, <span className="font-semibold">{user.name}</span> (
								{user.prn})
							</P>
							<Muted className="mt-2">
								You are logged in and ready to compete. Read the rulebook
								carefully before starting.
							</Muted>
						</CardContent>
					</Card>
				)}

				{/* Time Until Competition Starts */}
				<Card>
					<CardContent className="pt-6 text-center space-y-4">
						<H2 className="border-0">
							{competitionState.beforeStart
								? "Time Until Competition Starts"
								: competitionState.active
								? "Competition Status"
								: "Competition Status"}
						</H2>
						<p className="text-6xl font-mono font-bold text-foreground">
							{timeUntilStart}
						</p>
						<Muted>
							{competitionState.active
								? "Competition is live. You can start now."
								: competitionState.beforeStart
								? `Competition starts at ${new Date(
										competitionState.startTime
								  ).toLocaleTimeString()}`
								: "Competition has ended"}
						</Muted>
					</CardContent>
				</Card>

				{/* Action Buttons */}
				<div className="flex gap-4">
					<Button
						onClick={() => setShowRulebook(true)}
						variant="outline"
						className="flex-1"
					>
						View Rulebook
					</Button>
					<Button
						onClick={handleStartCompetition}
						disabled={!canStartCompetition}
						className="flex-1"
						size="lg"
					>
						{competitionState.active
							? "Start Competition"
							: competitionState.beforeStart
							? "Waiting for Competition Start"
							: "Competition Ended"}
					</Button>
				</div>

				{/* Competition Schedule */}
				<Card>
					<CardContent className="pt-6 space-y-2">
						<H3>Competition Schedule</H3>
						{gameConfig ? (
							<div className="space-y-4">
								<div className="grid grid-cols-2 gap-4 text-sm">
									<div>
										<Muted>Start Time</Muted>
										<P className="font-semibold">
											{new Date(
												gameConfig.competitionStartTime
											).toLocaleString()}
										</P>
									</div>
									<div>
										<Muted>End Time</Muted>
										<P className="font-semibold">
											{new Date(gameConfig.competitionEndTime).toLocaleString()}
										</P>
									</div>
								</div>
								<ul className="space-y-2 text-sm">
									{gameConfig.roundConfigs.map((round, idx) => {
										const startMin = gameConfig.roundConfigs
											.slice(0, idx)
											.reduce((acc, r) => acc + r.durationMs / 60000, 0);
										const endMin = startMin + round.durationMs / 60000;
										return (
											<li key={round.roundNumber}>
												Round {round.roundNumber} ({round.roundName}):{" "}
												{Math.round(startMin)}-{Math.round(endMin)} minutes (
												{round.durationMs / 60000} min duration)
											</li>
										);
									})}
									<li>Leaderboard Display: After completion</li>
								</ul>
							</div>
						) : (
							<div className="flex justify-center py-4">
								<Spinner />
							</div>
						)}
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
