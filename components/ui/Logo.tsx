import Image from "next/image";

export default function Logo() {
	return (
		<Image
			src={"logo.svg"}
			alt="Bit By Keystrokes Logo"
			height={100}
			width={120}
		/>
	);
}
