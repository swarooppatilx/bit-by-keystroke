"use client";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface SplitViewProps {
    left: React.ReactNode;
    right: React.ReactNode;
    className?: string;
}

export function SplitView({ left, right, className }: SplitViewProps) {
    return (
        <div className={cn("grid grid-cols-2 gap-4 h-full", className)}>
            <Card className="p-4 overflow-auto">
                {left}
            </Card>
            <Card className="p-4 overflow-auto">
                {right}
            </Card>
        </div>
    );
}
