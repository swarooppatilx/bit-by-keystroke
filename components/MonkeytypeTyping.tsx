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
	const startTimeRef = useRef<number | null>(null);
	const inputRef = useRef<HTMLTextAreaElement>(null);
	const completedRef = useRef(false);

	const focusInput = () => {
		const el = inputRef.current;
		if (!el) return;
		// Prevent the browser from scrolling the page when focusing the hidden textarea.
		try {
			(
				el as unknown as { focus: (opts?: { preventScroll?: boolean }) => void }
			).focus({ preventScroll: true });
		} catch {
			el.focus();
		}
	};

	// Reset state when text changes (e.g., refresh button in Round 0)
	useEffect(() => {
		setTypedText("");
		startTimeRef.current = null;
		completedRef.current = false;
	}, [text]);

	useEffect(() => {
		if (disabled) return;

		focusInput();

		// Auto-focus on any keypress
		const handleKeyDown = (e: KeyboardEvent) => {
			// Don't interfere with special keys
			if (e.ctrlKey || e.metaKey || e.altKey) return;

			// Focus the textarea if it's not already focused
			if (document.activeElement !== inputRef.current) {
				focusInput();
			}
		};

		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [disabled]);

	const handleChange = (value: string) => {
		if (disabled) return;

		if (startTimeRef.current === null) {
			startTimeRef.current = Date.now();
		}

		setTypedText(value);

		// Calculate WPM and accuracy
		const startedAt = startTimeRef.current;
		const elapsedMinutes = startedAt ? (Date.now() - startedAt) / 60000 : 0;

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
			let colorClass = "text-muted-foreground"; // Untyped
			let bgClass = "";
			let displayChar = char;

			if (index < typedText.length) {
				if (
					typedText[index] === char ||
					(typedText[index] == "-" && char == "\u2011")
				) {
					colorClass = "text-success font-semibold"; // Correct - green
				} else {
					colorClass = "text-destructive font-semibold"; // Error - red
					bgClass = "bg-destructive/20";
					displayChar = typedText[index]; // Show what was actually typed
				}
			} else if (index === typedText.length) {
				// Current character to be typed - add cursor
				bgClass = "bg-accent/30";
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
					className="flex-1 p-8 font-mono text-xl leading-relaxed cursor-text overflow-auto max-h-[70vh]"
					onClick={focusInput}
				>
					{renderCharacters()}
				</div>
				<textarea
					ref={inputRef as React.RefObject<HTMLTextAreaElement>}
					value={typedText}
					onChange={(e) => handleChange(e.target.value)}
					onPaste={(e) => e.preventDefault()}
					className="fixed top-0 left-0 opacity-0 w-px h-px -z-10"
					autoComplete="off"
					autoCorrect="off"
					autoCapitalize="off"
					spellCheck={false}
					maxLength={text.length}
				/>
			</div>
		</div>
	);
}
