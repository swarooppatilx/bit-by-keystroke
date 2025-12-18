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
	const [localRemaining, setLocalRemaining] = useState(serverTimeRemaining);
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
		if (Math.abs(lastServerTimeRef.current - serverTimeRemaining) > 500) {
			// Intentional sync with external server state - this is the correct pattern
			// for syncing with external data sources that update periodically
			setLocalRemaining(serverTimeRemaining);
			lastServerTimeRef.current = serverTimeRemaining;

			// Reset completion flag when server time updates significantly (new round)
			if (serverTimeRemaining > 1000 && hasCompletedRef.current) {
				hasCompletedRef.current = false;
			}
		}
	}, [serverTimeRemaining]);

	// Local countdown timer
	useEffect(() => {
		const interval = setInterval(() => {
			setLocalRemaining((prev) => {
				// Otherwise countdown smoothly
				const newRemaining = Math.max(0, prev - 100);
				onTimeUpdateRef.current?.(newRemaining);

				if (newRemaining <= 0 && !hasCompletedRef.current) {
					hasCompletedRef.current = true;
					onCompleteRef.current?.();
				}

				return newRemaining;
			});
		}, 100);

		return () => clearInterval(interval);
	}, []);

	const minutes = Math.floor(localRemaining / 60000);
	const seconds = Math.floor((localRemaining % 60000) / 1000);
	const progress =
		durationMs > 0 ? ((durationMs - localRemaining) / durationMs) * 100 : 0;
	const isLowTime = localRemaining < 60000;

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
