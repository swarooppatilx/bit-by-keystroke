"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface MonkeytypeTypingProps {
	text: string;
	onTypingChange: (typedText: string, wpm: number, accuracy: number) => void;
	onComplete?: () => void;
	className?: string;
	disabled?: boolean;
}

export function MonkeytypeTyping({
	text,
	onTypingChange,
	onComplete,
	className,
	disabled = false,
}: MonkeytypeTypingProps) {
	const [typedText, setTypedText] = useState("");
	const [startTime, setStartTime] = useState<number | null>(null);
	const inputRef = useRef<HTMLTextAreaElement>(null);
	const completedRef = useRef(false);

	// Reset state when text changes (e.g., refresh button in Round 0)
	useEffect(() => {
		setTypedText("");
		setStartTime(null);
		completedRef.current = false;
	}, [text]);

	useEffect(() => {
		if (disabled) return;

		inputRef.current?.focus();

		// Auto-focus on any keypress
		const handleKeyDown = (e: KeyboardEvent) => {
			// Don't interfere with special keys
			if (e.ctrlKey || e.metaKey || e.altKey) return;

			// Focus the textarea if it's not already focused
			if (document.activeElement !== inputRef.current) {
				inputRef.current?.focus();
			}
		};

		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [disabled]);

	const handleChange = (value: string) => {
		if (disabled) return;

		if (!startTime) {
			setStartTime(Date.now());
		}

		setTypedText(value);

		// Calculate WPM and accuracy
		const elapsedMinutes = startTime ? (Date.now() - startTime) / 60000 : 0;

		let correctChars = 0;
		for (let i = 0; i < value.length && i < text.length; i++) {
			if (value[i] === text[i]) correctChars++;
		}
		const accuracy =
			value.length > 0 ? (correctChars / value.length) * 100 : 100;

		// WPM is calculated based only on correct characters typed
		const wpm = elapsedMinutes > 0 ? correctChars / 5 / elapsedMinutes : 0;

		onTypingChange(value, wpm, accuracy);

		// Check if user completed typing the entire text
		if (value.length === text.length && !completedRef.current) {
			completedRef.current = true;
			onComplete?.();
		}
	};

	const renderCharacters = () => {
		const lines: React.ReactNode[][] = [[]];
		let currentLine = 0;

		text.split("").forEach((char, index) => {
			let colorClass = "text-[hsl(var(--typing-untyped))]"; // Untyped
			let bgClass = "";
			let displayChar = char;

			if (index < typedText.length) {
				if (
					typedText[index] === char ||
					(typedText[index] == "-" && char == "\u2011")
				) {
					colorClass = "text-[hsl(var(--typing-correct))] font-semibold"; // Correct - green
				} else {
					colorClass = "text-[hsl(var(--typing-incorrect))] font-semibold"; // Error - red
					bgClass = "bg-[hsl(var(--typing-incorrect))]/20";
					displayChar = typedText[index]; // Show what was actually typed
				}
			} else if (index === typedText.length) {
				// Current character to be typed - add cursor
				bgClass = "bg-[hsl(var(--typing-cursor))]/30";
			}

			// Handle special characters for display
			if (char === "\n") {
				// For newlines, show error indicator if wrong but always break line
				if (index < typedText.length && typedText[index] !== "\n") {
					lines[currentLine].push(
						<span key={index} className={cn("font-mono", colorClass, bgClass)}>
							{displayChar}
						</span>
					);
				}
				currentLine++;
				lines[currentLine] = [];
				return;
			} else if (char === "\t") {
				lines[currentLine].push(
					<span key={index} className={cn("font-mono", colorClass, bgClass)}>
						{displayChar === "\t"
							? String.fromCharCode(parseInt("0x00A0")).repeat(3)
							: displayChar}
					</span>
				);
				return;
			} else if (char === " ") {
				lines[currentLine].push(
					<span key={index} className={cn("font-mono", colorClass, bgClass)}>
						{displayChar === " "
							? String.fromCharCode(parseInt("0x00A0"))
							: displayChar}
					</span>
				);
				return;
			}

			lines[currentLine].push(
				<span key={index} className={cn("font-mono", colorClass, bgClass)}>
					{displayChar}
				</span>
			);
		});

		return lines.map((line, idx) => (
			<div key={idx} className="whitespace-pre-wrap break-all">
				{line.length > 0 ? (
					line
				) : (
					<span className="font-mono">
						{String.fromCharCode(parseInt("0x00A0"))}
					</span>
				)}
			</div>
		));
	};

	return (
		<div
			className={cn(
				"flex flex-col items-center justify-center py-4",
				className
			)}
		>
			<div className="w-full h-full flex flex-col">
				<div
					className="flex-1 p-8 font-mono text-xl leading-relaxed cursor-text overflow-hidden"
					onClick={() => inputRef.current?.focus()}
				>
					{renderCharacters()}
				</div>
				<textarea
					ref={inputRef as React.RefObject<HTMLTextAreaElement>}
					value={typedText}
					onChange={(e) => handleChange(e.target.value)}
					onPaste={(e) => e.preventDefault()}
					className="sr-only"
					autoComplete="off"
					autoCorrect="off"
					autoCapitalize="off"
					spellCheck="false"
					maxLength={text.length}
				/>
			</div>
		</div>
	);
}
