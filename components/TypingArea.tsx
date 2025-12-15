"use client";

import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useRef, useEffect } from "react";

interface TypingAreaProps {
    placeholder?: string;
    value: string;
    onChange: (value: string) => void;
    readOnly?: boolean;
    className?: string;
    autoFocus?: boolean;
}

export function TypingArea({
    placeholder = "Start typing here...",
    value,
    onChange,
    readOnly = false,
    className,
    autoFocus = true,
}: TypingAreaProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (autoFocus && textareaRef.current) {
            textareaRef.current.focus();
        }
    }, [autoFocus]);

    return (
        <Card className={cn("p-4 border-2", className)}>
            <Textarea
                ref={textareaRef}
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                readOnly={readOnly}
                className="font-mono min-h-75 resize-none text-base"
            />
        </Card>
    );
}
