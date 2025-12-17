"use client";

import { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Muted } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

interface MemoryTypeProps {
	wordList: string[];
	onTypingChange: (
		correctWords: number,
		totalAttempts: number,
		accuracy: number,
		wpm: number
	) => void;
	onComplete?: () => void;
	className?: string;
	disabled?: boolean;
	orderMatters?: boolean;
	forceComplete?: boolean;
	maxAttemptsPerWord?: number;
}

interface SubmittedWord {
	word: string;
	isCorrect: boolean;
	timestamp: number;
	hidden?: boolean;
	attemptNumber?: number;
}

export default function MemoryType({
	wordList,
	onTypingChange,
	onComplete,
	className,
	disabled = false,
	orderMatters = false,
	forceComplete = false,
	maxAttemptsPerWord = 3,
}: MemoryTypeProps) {
	const STORAGE_KEY = 'memoryType_state';
	
	const [currentInput, setCurrentInput] = useState("");
	const [submittedWords, setSubmittedWords] = useState<SubmittedWord[]>([]);
	const [startTime, setStartTime] = useState<number | null>(null);
	const [currentWpm, setCurrentWpm] = useState(0);
	const [expectedOrderIndex, setExpectedOrderIndex] = useState(0);
	const [attemptsPerPosition, setAttemptsPerPosition] = useState<Map<number, number>>(new Map());
	const inputRef = useRef<HTMLInputElement>(null);
	const completedRef = useRef(false);
	const hideTimeoutsRef = useRef<Map<number, NodeJS.Timeout>>(new Map());
	const normalizedWordList = useRef<Set<string>>(
		new Set(wordList.map((w) => w.toLowerCase().trim()))
	);

	// Load cached state on mount
	useEffect(() => {
		try {
			const cached = localStorage.getItem(STORAGE_KEY);
			if (cached) {
				const parsed = JSON.parse(cached);
				// Mark all restored words as hidden (they're from a previous session)
				const restoredWords = (parsed.submittedWords || []).map((w: SubmittedWord) => ({
					...w,
					hidden: true,
				}));
				setSubmittedWords(restoredWords);
				setStartTime(parsed.startTime || null);
				setExpectedOrderIndex(parsed.expectedOrderIndex || 0);
				setCurrentWpm(parsed.currentWpm || 0);
				if (parsed.attemptsPerPosition) {
					setAttemptsPerPosition(new Map(Object.entries(parsed.attemptsPerPosition).map(([k, v]) => [Number(k), v as number])));
				}
				
				// Recalculate metrics from cached state
				if (restoredWords.length > 0) {
					const correctWords = restoredWords.filter((w: SubmittedWord) => w.isCorrect).length;
					const totalAttempts = restoredWords.length;
					const accuracy = orderMatters
						? totalAttempts > 0 ? ((parsed.expectedOrderIndex || 0) / totalAttempts) * 100 : 100
						: totalAttempts > 0 ? (correctWords / totalAttempts) * 100 : 100;
					onTypingChange(correctWords, totalAttempts, accuracy, parsed.currentWpm || 0);
				}
			}
		} catch (error) {
			console.error('Failed to load cached state:', error);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// Save state to localStorage whenever it changes
	useEffect(() => {
		if (submittedWords.length > 0 || startTime) {
			try {
				localStorage.setItem(STORAGE_KEY, JSON.stringify({
					submittedWords,
					startTime,
					expectedOrderIndex,
					currentWpm,
					attemptsPerPosition: Object.fromEntries(attemptsPerPosition),
				}));
			} catch (error) {
				console.error('Failed to save state:', error);
			}
		}
	}, [submittedWords, startTime, expectedOrderIndex, currentWpm, attemptsPerPosition]);

	useEffect(() => {
		if (!disabled) {
			inputRef.current?.focus();
		}
	}, [disabled]);

	// Cleanup timeouts on unmount
	useEffect(() => {
		const timeouts = hideTimeoutsRef.current;
		return () => {
			timeouts.forEach(timeout => clearTimeout(timeout));
			timeouts.clear();
		};
	}, []);

	useEffect(() => {
		// Update word list if it changes
		normalizedWordList.current = new Set(
			wordList.map((w) => w.toLowerCase().trim())
		);
	}, [wordList]);

	const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === "Enter" && currentInput.trim()) {
			e.preventDefault();
			submitWord();
		}
	};

	const submitWord = () => {
		if (!startTime) {
			setStartTime(Date.now());
		}

		const trimmedWord = currentInput.trim();
		if (!trimmedWord) return;

		// Case-insensitive comparison
		const normalizedInput = trimmedWord.toLowerCase();

		let isCorrect: boolean;
		let currentAttempts = 0;
		
		if (orderMatters) {
			// In order mode, check if this is the expected next word
			const expectedWord = wordList[expectedOrderIndex]?.toLowerCase().trim();
			isCorrect = normalizedInput === expectedWord;
			
			// Check attempts for this position
			currentAttempts = attemptsPerPosition.get(expectedOrderIndex) || 0;
			
			// Check if max attempts reached for this position
			if (currentAttempts >= maxAttemptsPerWord) {
				setCurrentInput("");
				inputRef.current?.focus();
				return;
			}
			
			// Increment attempts for this position
			setAttemptsPerPosition(prev => new Map(prev).set(expectedOrderIndex, currentAttempts + 1));
			
			if (isCorrect) {
				setExpectedOrderIndex(prev => prev + 1);
			}
		} else {
			// In unordered mode, check if word was already submitted
			const alreadySubmitted = submittedWords.some(
				(w) => w.word.toLowerCase() === normalizedInput
			);

			if (alreadySubmitted) {
				setCurrentInput("");
				inputRef.current?.focus();
				return;
			}
			
			// Any word from the list is correct
			isCorrect = normalizedWordList.current.has(normalizedInput);
		}

		const newSubmittedWords = [
			...submittedWords,
			{
				word: trimmedWord,
				isCorrect,
				timestamp: Date.now(),
				hidden: false,
				attemptNumber: orderMatters ? currentAttempts + 1 : undefined,
			},
		];

		setSubmittedWords(newSubmittedWords);
		setCurrentInput("");

		// Auto-hide the word after 3 seconds
		const wordIndex = newSubmittedWords.length - 1;
		const timeoutId = setTimeout(() => {
			setSubmittedWords(prev => 
				prev.map((w, i) => 
					i === wordIndex ? { ...w, hidden: true } : w
				)
			);
			hideTimeoutsRef.current.delete(wordIndex);
		}, 3000);
		hideTimeoutsRef.current.set(wordIndex, timeoutId);

		// Calculate metrics
		const correctWords = newSubmittedWords.filter((w) => w.isCorrect).length;
		const totalAttempts = newSubmittedWords.length;
		
		// In order mode, accuracy is based on sequential correctness
		// In unordered mode, accuracy is based on any correct words
		const accuracy = orderMatters
			? totalAttempts > 0 ? (expectedOrderIndex / totalAttempts) * 100 : 100
			: totalAttempts > 0 ? (correctWords / totalAttempts) * 100 : 100;

		// Calculate WPM - only count correct words
		const currentTime = Date.now();
		const elapsedMinutes = startTime ? (currentTime - startTime) / 60000 : 0;
		const correctCharacters = newSubmittedWords
			.filter((w) => w.isCorrect)
			.reduce((acc, w) => acc + w.word.length, 0);
		const wpm = elapsedMinutes > 0 ? correctCharacters / 5 / elapsedMinutes : 0;

		setCurrentWpm(wpm);
		onTypingChange(correctWords, totalAttempts, accuracy, wpm);

		// Check completion
		const isComplete = orderMatters
			? expectedOrderIndex === wordList.length
			: correctWords === wordList.length;
			
		if (isComplete && !completedRef.current) {
			completedRef.current = true;
			localStorage.removeItem(STORAGE_KEY);
			onComplete?.();
		}

		// Focus back on input
		inputRef.current?.focus();
	};

	// Handle forced completion when time runs out
	useEffect(() => {
		if (forceComplete && !completedRef.current) {
			completedRef.current = true;
			localStorage.removeItem(STORAGE_KEY);
			onComplete?.();
		}
	}, [forceComplete, onComplete]);

	const handleInputChange = (value: string) => {
		// Prevent spaces in the middle of words, but allow typing
		setCurrentInput(value);
	};

	return (
		<div className={cn("space-y-6", className)}>
			{/* Input Area */}
			<Card>
				<CardContent className="p-6 space-y-3">
					<Input
						ref={inputRef}
						value={currentInput}
						onChange={(e) => handleInputChange(e.target.value)}
						onKeyDown={handleKeyDown}
						placeholder="Type a word and press Enter..."
						className="text-lg font-mono"
						disabled={disabled}
						autoComplete="off"
						autoCorrect="off"
						autoCapitalize="off"
						spellCheck="false"
					/>
					<div className="flex items-center justify-between">
						<Muted className="text-sm">
							Press{" "}
							<kbd className="px-2 py-1 text-xs bg-white border-black text-black rounded border">
								Enter
							</kbd>{" "}
							to submit each word
						</Muted>
					<div className="flex items-center gap-2">
						{orderMatters && (
							<>
								<Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-600 dark:bg-amber-950 dark:text-amber-400">
									<svg
										className="w-3 h-3 mr-1"
										fill="none"
										stroke="currentColor"
										viewBox="0 0 24 24"
									>
										<path
											strokeLinecap="round"
											strokeLinejoin="round"
											strokeWidth={2}
											d="M4 6h16M4 12h16M4 18h16"
										/>
									</svg>
									Order Matters
								</Badge>
								{expectedOrderIndex < wordList.length && (
									<Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-600 dark:bg-blue-950 dark:text-blue-400">
										Word #{expectedOrderIndex + 1} - {maxAttemptsPerWord - (attemptsPerPosition.get(expectedOrderIndex) || 0)} attempts left
									</Badge>
								)}
							</>
						)}
					</div>
				</div>
			</CardContent>
		</Card>			{/* Submitted Words Display */}
			{submittedWords.length > 0 && (
				<Card>
					<CardContent className="p-6 space-y-4">
						<div className="flex items-center justify-between">
							<Muted>Submitted Words</Muted>
							<div className="flex gap-2">
								<Badge variant="outline">
									<svg
										className="w-3 h-3 mr-1 text-green-700 dark:text-green-500"
										fill="none"
										stroke="currentColor"
										viewBox="0 0 24 24"
									>
										<path
											strokeLinecap="round"
											strokeLinejoin="round"
											strokeWidth={2}
											d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
										/>
									</svg>
									{submittedWords.filter((w) => w.isCorrect).length}
								</Badge>
								<Badge variant="outline">
									<svg
										className="w-3 h-3 mr-1 text-red-700 dark:text-red-500"
										fill="none"
										stroke="currentColor"
										viewBox="0 0 24 24"
									>
										<path
											strokeLinecap="round"
											strokeLinejoin="round"
											strokeWidth={2}
											d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
										/>
									</svg>
									{submittedWords.filter((w) => !w.isCorrect).length}
								</Badge>
							</div>
						</div>

						<div className="flex flex-wrap gap-2">
							{submittedWords.map((item, idx) => (
								<Badge
									key={idx}
									variant={item.isCorrect ? "outline" : "destructive"}
									className={cn(
										"flex items-center gap-1 px-3 py-1.5 font-mono text-sm",
										item.isCorrect &&
											"border-green-700 bg-green-50 text-green-800 dark:border-green-500 dark:bg-green-950 dark:text-green-400"
									)}
								>
									{orderMatters && item.attemptNumber && (
										<span className="text-xs opacity-60">
											#{idx + 1} (try {item.attemptNumber})
										</span>
									)}
									{orderMatters && !item.attemptNumber && (
										<span className="text-xs opacity-60">#{idx + 1}</span>
									)}
									{item.isCorrect ? (
										<svg
											className="w-3 h-3"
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
									) : (
										<svg
											className="w-3 h-3"
											fill="none"
											stroke="currentColor"
											viewBox="0 0 24 24"
										>
											<path
												strokeLinecap="round"
												strokeLinejoin="round"
												strokeWidth={2}
												d="M6 18L18 6M6 6l12 12"
											/>
										</svg>
									)}
									<span className={!item.isCorrect ? "line-through" : ""}>
										{item.hidden ? "•••" : item.word}
									</span>
								</Badge>
							))}
						</div>
					</CardContent>
				</Card>
			)}

			{/* Stats Summary */}
			{submittedWords.length > 0 && (
				<Card>
					<CardContent className="p-6">
						<div className="grid grid-cols-4 gap-6">
							<div className="text-center space-y-1">
								<p className="text-3xl font-bold font-mono">
									{submittedWords.filter((w) => w.isCorrect).length}
								</p>
								<Muted className="text-xs">Correct</Muted>
							</div>
							<div className="text-center space-y-1">
								<p className="text-3xl font-bold font-mono">
									{submittedWords.length}
								</p>
								<Muted className="text-xs">Attempts</Muted>
							</div>
							<div className="text-center space-y-1">
								<p className="text-3xl font-bold font-mono">
									{submittedWords.length > 0
										? Math.round(
												(submittedWords.filter((w) => w.isCorrect).length /
													submittedWords.length) *
													100
										  )
										: 0}
									%
								</p>
								<Muted className="text-xs">Accuracy</Muted>
							</div>
							<div className="text-center space-y-1">
								<p className="text-3xl font-bold font-mono">
									{Math.round(currentWpm)}
								</p>
								<Muted className="text-xs">WPM</Muted>
							</div>
						</div>
					</CardContent>
				</Card>
			)}
		</div>
	);
}
