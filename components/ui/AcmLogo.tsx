"use client";

import Image from "next/image";
import { useTheme } from "next-themes";
import { useState, useEffect } from "react";

export default function AcmLogo() {
    const { resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Prevent hydration mismatch
    if (!mounted) {
        return (
            <Image
                src={"/acm-logo-light.png"}
                alt="ACM Logo"
                height={60}
                width={60}
            />
        );
    }

    return (
        <Image
            src={resolvedTheme === "dark" ? "/acm-logo-light.png" : "/acm-logo-dark.png"}
            alt="ACM Logo"
            height={60}
            width={60}
        />
    );
}
