import * as React from "react";
import { cn } from "@/lib/utils";

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
    value?: number;
    max?: number;
}

const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
    ({ className, value = 0, max = 100, ...props }, ref) => {
        const percentage = Math.min((value / max) * 100, 100);

        return (
            <div
                ref={ref}
                className={cn("relative h-4 w-full overflow-hidden rounded-full bg-slate-800", className)}
                {...props}
            >
                <div
                    className="h-full w-full flex-1 bg-slate-50 transition-all"
                    style={{ width: `${percentage}%` }}
                />
            </div>
        );
    }
);
Progress.displayName = "Progress";

export { Progress };
