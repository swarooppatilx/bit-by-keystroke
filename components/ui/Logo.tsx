"use client";

import Image from "next/image";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export default function Logo() {
	const { resolvedTheme } = useTheme();
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		setMounted(true);
	}, []);

	// Prevent hydration mismatch
	if (!mounted) {
		return (
			<Image
				src={"/logo.svg"}
				alt="Bit By Keystrokes Logo"
				height={100}
				width={120}
			/>
		);
	}

	return (
		<Image
			src={resolvedTheme === "dark" ? "/logo-light.svg" : "/logo.svg"}
			alt="Bit By Keystrokes Logo"
			height={100}
			width={120}
		/>
	);
}
