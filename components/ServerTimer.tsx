"use client";

import { useEffect, useState, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ServerTimerProps {
	onTimeUpdate?: (serverTime: number) => void;
	className?: string;
}

export function ServerTimer({ onTimeUpdate, className }: ServerTimerProps) {
	const [time, setTime] = useState<string>("Loading...");
	const offsetRef = useRef<number>(0);
	const onTimeUpdateRef = useRef(onTimeUpdate);

	// Keep callback ref up to date
	useEffect(() => {
		onTimeUpdateRef.current = onTimeUpdate;
	}, [onTimeUpdate]);

	useEffect(() => {
		async function syncTime() {
			try {
				const res = await fetch("/api/time");
				const data = await res.json();
				const serverTime = data.unix;
				const clientTime = Date.now();
				offsetRef.current = serverTime - clientTime;
			} catch (error) {
				console.error("Failed to sync time:", error);
			}
		}

		syncTime();

		// Update display every second using the offset
		const displayInterval = setInterval(() => {
			const adjustedTime = new Date(Date.now() + offsetRef.current);
			setTime(adjustedTime.toLocaleTimeString());
			onTimeUpdateRef.current?.(Date.now() + offsetRef.current);
		}, 1000);

		// Re-sync with server every 10 seconds to correct drift
		const syncInterval = setInterval(() => {
			syncTime();
		}, 10000);

		return () => {
			clearInterval(displayInterval);
			clearInterval(syncInterval);
		};
	}, []);

	return (
		<Badge variant="secondary" className={cn("font-mono text-base", className)}>
			{time}
		</Badge>
	);
}
