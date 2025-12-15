"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ServerTimerProps {
    onTimeUpdate?: (serverTime: number) => void;
    className?: string;
}

export function ServerTimer({ onTimeUpdate, className }: ServerTimerProps) {
    const [time, setTime] = useState<string>("Loading...");
    const [offset, setOffset] = useState<number>(0);

    useEffect(() => {
        async function syncTime() {
            try {
                const res = await fetch("/api/time");
                const data = await res.json();
                const serverTime = data.unix;
                const clientTime = Date.now();
                setOffset(serverTime - clientTime);
            } catch (error) {
                console.error("Failed to sync time:", error);
            }
        }

        syncTime();

        const interval = setInterval(() => {
            const adjustedTime = new Date(Date.now() + offset);
            setTime(adjustedTime.toLocaleTimeString());
            onTimeUpdate?.(Date.now() + offset);
        }, 100);

        return () => clearInterval(interval);
    }, [onTimeUpdate, offset]);

    return (
        <Badge variant="secondary" className={cn("font-mono text-base", className)}>
            {time}
        </Badge>
    );
}
