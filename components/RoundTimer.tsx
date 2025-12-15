"use client";

import { useEffect, useState, useRef } from "react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface RoundTimerProps {
    durationMs: number;
    onTimeUpdate?: (remaining: number) => void;
    onComplete?: () => void;
    className?: string;
}

export function RoundTimer({ durationMs, onTimeUpdate, onComplete, className }: RoundTimerProps) {
    const [remaining, setRemaining] = useState(durationMs);
    const onTimeUpdateRef = useRef(onTimeUpdate);
    const onCompleteRef = useRef(onComplete);

    // Keep refs up to date
    useEffect(() => {
        onTimeUpdateRef.current = onTimeUpdate;
        onCompleteRef.current = onComplete;
    }, [onTimeUpdate, onComplete]);

    useEffect(() => {
        // Reset remaining time when durationMs changes
        setRemaining(durationMs);
    }, [durationMs]);

    useEffect(() => {
        const interval = setInterval(() => {
            setRemaining((prev) => {
                const newRemaining = Math.max(0, prev - 100);
                onTimeUpdateRef.current?.(newRemaining);

                if (newRemaining <= 0) {
                    onCompleteRef.current?.();
                }

                return newRemaining;
            });
        }, 100);

        return () => clearInterval(interval);
    }, []);

    const minutes = Math.floor(remaining / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    const progress = ((durationMs - remaining) / durationMs) * 100;
    const isLowTime = remaining < 60000;

    return (
        <div className={cn("space-y-2", className)}>
            <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Time Remaining</span>
                <span className={cn(
                    "text-2xl font-mono font-semibold",
                    isLowTime && "text-destructive"
                )}>
                    {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
                </span>
            </div>
            <Progress
                value={progress}
                className={cn(
                    "h-2",
                    isLowTime && "[&>div]:bg-destructive"
                )}
            />
        </div>
    );
}
