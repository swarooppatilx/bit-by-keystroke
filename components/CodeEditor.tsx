"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Muted } from "@/components/ui/typography";

interface CodeEditorProps {
	initialCode: string;
	onCodeChange: (
		code: string,
		metrics: {
			wpm: number;
			accuracy: number;
			timeElapsed: number;
		}
	) => void;
	onComplete: () => void;
	onManualSubmit?: () => void;
	disabled?: boolean;
	targetCode: string;
	ignoreWhitespace?: boolean;
}

export function CodeEditor({
	initialCode,
	onCodeChange,
	onComplete,
	onManualSubmit,
	disabled = false,
	targetCode,
	ignoreWhitespace = false,
}: CodeEditorProps) {
	const [code, setCode] = useState(initialCode);
	const [isCompleted, setIsCompleted] = useState(false);
	const startTimeRef = useRef<number | null>(null);
	const textareaRef = useRef<HTMLTextAreaElement>(null);

	const initialRows = useMemo(() => {
		const lineCount = Math.max(1, targetCode.split("\n").length);
		return Math.min(80, Math.max(14, lineCount + 2));
	}, [targetCode]);

	const resizeTextarea = useCallback(() => {
		const el = textareaRef.current;
		if (!el) return;
		// Shrink first, then grow to fit content.
		el.style.height = "0px";
		el.style.height = `${el.scrollHeight}px`;
	}, []);

	useLayoutEffect(() => {
		resizeTextarea();
	}, [code, targetCode, resizeTextarea]);

	const normalizeWhitespace = (text: string) => {
		return text
			.replace(/\r\n/g, "\n") // Normalize line endings
			.replace(/\t/g, "  ") // Convert tabs to spaces
			.split("\n")
			.map((line) => line.trim()) // Trim each line
			.filter((line) => line.length > 0) // Remove empty lines
			.join("\n");
	};

	const calculateMetrics = (currentCode: string) => {
		const timeElapsed = startTimeRef.current
			? (Date.now() - startTimeRef.current) / 1000
			: 0;
		const timeInMinutes = timeElapsed / 60;

		// Choose comparison method based on ignoreWhitespace setting
		const comparisonCurrent = ignoreWhitespace
			? normalizeWhitespace(currentCode)
			: currentCode;
		const comparisonTarget = ignoreWhitespace
			? normalizeWhitespace(targetCode)
			: targetCode;

		// Calculate accuracy by comparing versions
		let correctChars = 0;
		const minLength = Math.min(
			comparisonCurrent.length,
			comparisonTarget.length
		);

		for (let i = 0; i < minLength; i++) {
			if (comparisonCurrent[i] === comparisonTarget[i]) {
				correctChars++;
			}
		}

		const accuracy =
			comparisonCurrent.length > 0
				? Math.round(
						(correctChars /
							Math.max(comparisonCurrent.length, comparisonTarget.length)) *
							100
				  )
				: 100;

		// Calculate WPM based only on correct characters typed
		const words = correctChars / 5; // Standard: 5 characters = 1 word
		const wpm = timeInMinutes > 0 ? Math.round(words / timeInMinutes) : 0;

		return { wpm, accuracy, timeElapsed };
	};

	const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
		if (disabled || isCompleted) return;
		if (startTimeRef.current === null) {
			startTimeRef.current = Date.now();
		}

		const newCode = e.target.value;
		setCode(newCode);
		resizeTextarea();

		const metrics = calculateMetrics(newCode);
		onCodeChange(newCode, metrics);

		// Check if code matches target (with or without whitespace normalization)
		const codeMatches = ignoreWhitespace
			? normalizeWhitespace(newCode) === normalizeWhitespace(targetCode)
			: newCode === targetCode;

		if (codeMatches && !isCompleted) {
			setIsCompleted(true);
			onComplete();
		}
	};

	const isCodePerfect = ignoreWhitespace
		? normalizeWhitespace(code) === normalizeWhitespace(targetCode)
		: code === targetCode;

	const handleManualSubmitClick = () => {
		if (!isCompleted && onManualSubmit) {
			setIsCompleted(true);
			onManualSubmit();
		}
	};

	return (
		<div className="space-y-2">
			<Card>
				<CardContent className="p-0">
					<textarea
						ref={textareaRef}
						value={code}
						onChange={handleChange}
						onPaste={(e) => e.preventDefault()}
						disabled={disabled}
						rows={initialRows}
						className="w-full p-4 font-mono text-sm bg-background border-0 rounded-lg resize-none overflow-hidden focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50 disabled:cursor-not-allowed"
						spellCheck={false}
						autoCapitalize="off"
						autoComplete="off"
						autoCorrect="off"
					/>
				</CardContent>
			</Card>
			<div className="flex justify-between items-center px-1">
				<Muted className="text-xs">
					Click anywhere to edit • {code.length} / {targetCode.length}{" "}
					characters
				</Muted>
				<div className="flex items-center gap-2">
					{isCodePerfect && !isCompleted && (
						<Muted className="text-xs text-green-600 dark:text-green-400 font-semibold">
							✓ Code matches perfectly!
						</Muted>
					)}
					{!disabled && !isCompleted && (
						<Button
							onClick={handleManualSubmitClick}
							size="sm"
							variant="outline"
							className="h-7 text-xs"
						>
							Submit
						</Button>
					)}
				</div>
			</div>
		</div>
	);
}
