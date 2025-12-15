"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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

    useEffect(() => {
        const interval = setInterval(() => {
            setRemaining((prev) => {
                const newRemaining = Math.max(0, prev - 100);
                onTimeUpdate?.(newRemaining);

                if (newRemaining <= 0) {
                    onComplete?.();
                }

                return newRemaining;
            });
        }, 100);

        return () => clearInterval(interval);
    }, [onTimeUpdate, onComplete]);

    const minutes = Math.floor(remaining / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    const centiseconds = Math.floor((remaining % 1000) / 10);
    const progress = ((durationMs - remaining) / durationMs) * 100;

    return (
        <Card className={cn("p-4 space-y-2", className)}>
            <Badge variant={remaining < 60000 ? "destructive" : "default"} className="text-lg font-mono w-full text-center py-2">
                {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}.
                {String(centiseconds).padStart(2, "0")}
            </Badge>
            <Progress value={progress} max={100} />
        </Card>
    );
}
