"use client";

import { useEffect, useState, useRef } from "react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface RoundTimerProps {
	serverTimeRemaining: number; // Server-synchronized time remaining in milliseconds
	durationMs: number;
	onTimeUpdate?: (remaining: number) => void;
	onComplete?: () => void;
	className?: string;
}

export function RoundTimer({
	serverTimeRemaining,
	durationMs,
	onTimeUpdate,
	onComplete,
	className,
}: RoundTimerProps) {
	// Initialize state from server time
	const [localRemaining, setLocalRemaining] = useState(() => serverTimeRemaining);
	const lastServerTimeRef = useRef(serverTimeRemaining);
	const onTimeUpdateRef = useRef(onTimeUpdate);
	const onCompleteRef = useRef(onComplete);
	const hasCompletedRef = useRef(false);

	// Keep refs up to date
	useEffect(() => {
		onTimeUpdateRef.current = onTimeUpdate;
		onCompleteRef.current = onComplete;
	}, [onTimeUpdate, onComplete]);

	// Sync with server time whenever it changes
	useEffect(() => {
		// Check if server time has actually changed (not just a re-render)
		const timeDiff = Math.abs(lastServerTimeRef.current - serverTimeRemaining);
		if (timeDiff > 500) {
			// Update the ref and state together
			lastServerTimeRef.current = serverTimeRemaining;

			// Reset completion flag when server time updates significantly (new round)
			if (serverTimeRemaining > 1000 && hasCompletedRef.current) {
				hasCompletedRef.current = false;
			}

			// This is a legitimate case of syncing with external server state.
			// The server time is the source of truth and we need to update local state
			// when it changes significantly to stay in sync with the server clock.
			// eslint-disable-next-line react-hooks/set-state-in-effect
			setLocalRemaining(() => serverTimeRemaining);
		}
	}, [serverTimeRemaining]);

	// Local countdown timer
	useEffect(() => {
		const interval = setInterval(() => {
			setLocalRemaining((prev) => {
				// Otherwise countdown smoothly
				const newRemaining = Math.max(0, prev - 100);

				if (newRemaining <= 0 && !hasCompletedRef.current) {
					hasCompletedRef.current = true;
					queueMicrotask(() => onCompleteRef.current?.());
				}

				// Call onTimeUpdate outside of state update
				queueMicrotask(() => onTimeUpdateRef.current?.(newRemaining));

				return newRemaining;
			});
		}, 100);

		return () => clearInterval(interval);
	}, []);

	const minutes = Math.floor(localRemaining / 60000);
	const seconds = Math.floor((localRemaining % 60000) / 1000);
	const progress =
		durationMs > 0 ? ((durationMs - localRemaining) / durationMs) * 100 : 0;

	return (
		<div className={cn("space-y-2", className)}>
			<div className="flex justify-between items-center">
				<span className="text-sm text-muted-foreground">Time Remaining</span>
				<span className="text-2xl font-mono font-semibold">
					{String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
				</span>
			</div>
			<Progress value={progress} className="h-2" />
		</div>
	);
}
