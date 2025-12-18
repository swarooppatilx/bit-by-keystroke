"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface LiveMetricHUDProps {
    wpm: number;
    accuracy: number;
    timeRemaining: string;
    className?: string;
}

export function LiveMetricHUD({ wpm, accuracy, timeRemaining, className }: LiveMetricHUDProps) {
    return (
        <Card className={cn("flex justify-between items-center gap-4 p-4", className)}>
            <div className="flex-1">
                <p className="text-sm text-muted-foreground mb-1">WPM</p>
                <p className="text-3xl font-bold">{Math.round(wpm)}</p>
            </div>
            <div className="flex-1">
                <p className="text-sm text-muted-foreground mb-1">Accuracy</p>
                <p className="text-3xl font-bold">
                    {Math.round(accuracy)}%
                </p>
            </div>
            <div className="flex-1">
                <p className="text-sm text-muted-foreground mb-1">Time Remaining</p>
                <Badge variant="outline" className="text-lg font-mono">
                    {timeRemaining}
                </Badge>
            </div>
        </Card>
    );
}
