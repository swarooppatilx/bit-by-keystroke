import React from "react";
import { cn } from "@/lib/utils";

export type TypographyProps = React.HTMLAttributes<HTMLElement>;

export const H1 = React.forwardRef<HTMLHeadingElement, TypographyProps>(({ className, ...props }, ref) => (
    <h1 ref={ref} className={cn("text-2xl font-semibold tracking-tight", className)} {...props} />
));
H1.displayName = "H1";

export const H2 = React.forwardRef<HTMLHeadingElement, TypographyProps>(({ className, ...props }, ref) => (
    <h2 ref={ref} className={cn("text-xl font-semibold tracking-tight", className)} {...props} />
));
H2.displayName = "H2";

export const H3 = React.forwardRef<HTMLHeadingElement, TypographyProps>(({ className, ...props }, ref) => (
    <h3 ref={ref} className={cn("text-lg font-semibold tracking-tight", className)} {...props} />
));
H3.displayName = "H3";

export const H4 = React.forwardRef<HTMLHeadingElement, TypographyProps>(({ className, ...props }, ref) => (
    <h4 ref={ref} className={cn("text-base font-semibold tracking-tight", className)} {...props} />
));
H4.displayName = "H4";

export const P = React.forwardRef<HTMLParagraphElement, TypographyProps>(({ className, ...props }, ref) => (
    <p ref={ref} className={cn("text-sm leading-relaxed", className)} {...props} />
));
P.displayName = "P";

export const Muted = React.forwardRef<HTMLParagraphElement, TypographyProps>(({ className, ...props }, ref) => (
    <p ref={ref} className={cn("text-xs text-muted-foreground", className)} {...props} />
));
Muted.displayName = "Muted";
