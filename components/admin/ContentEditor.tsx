"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { H3, Muted } from "@/components/ui/typography";

interface ContentEditorProps {
    onUpdate: () => void;
}

export function ContentEditor({ onUpdate }: ContentEditorProps) {
    const [bootText, setBootText] = useState("");
    const [codeText, setCodeText] = useState("");
    const [errorText, setErrorText] = useState("");
    const [errorCodeText, setErrorCodeText] = useState("");
    const [memoryWords, setMemoryWords] = useState("");
    const [loading, setLoading] = useState(false);
    const { addToast } = useToast();

    // Fetch current content
    useState(() => {
        Promise.all([
            fetch("/api/competition/assets?type=boot").then(r => r.json()),
            fetch("/api/competition/assets?type=code").then(r => r.json()),
            fetch("/api/competition/assets?type=error").then(r => r.json()),
            fetch("/api/competition/assets?type=errorCode").then(r => r.json()),
            fetch("/api/competition/assets?type=memory").then(r => r.json()),
        ]).then(([boot, code, error, errorCode, memory]) => {
            setBootText(boot.asset);
            setCodeText(code.asset);
            setErrorText(error.asset);
            setErrorCodeText(errorCode.asset);
            setMemoryWords(Array.isArray(memory.asset) ? memory.asset.join("\n") : memory.asset);
        });
    });

    const handleSave = async (type: string, content: string) => {
        setLoading(true);

        try {
            const res = await fetch("/api/competition/assets", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    type,
                    asset: type === "memory" ? content.split("\n").filter(w => w.trim()) : content
                }),
            });

            if (!res.ok) throw new Error("Failed to save");

            addToast({
                title: "Success",
                description: `Round ${type} content saved successfully`,
                variant: "success",
            });
            onUpdate();
        } catch (error) {
            console.error("Save failed:", error);
            addToast({
                title: "Error",
                description: "Failed to save content",
                variant: "error",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <H3>Content Management</H3>
                <Muted>Edit typing content for each round</Muted>
            </div>

            {/* Boot Round */}
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>Round 0: Boot/Warm-up Text</CardTitle>
                        <Badge variant="outline">{bootText.length} chars</Badge>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-semibold">Warm-up Text</label>
                        <textarea
                            value={bootText}
                            onChange={(e) => setBootText(e.target.value)}
                            className="w-full h-32 px-3 py-2 bg-muted-background border border-border rounded-lg text-sm font-mono"
                            placeholder="Enter warm-up text..."
                        />
                    </div>
                    <Button
                        onClick={() => handleSave("boot", bootText)}
                        disabled={loading}
                    >
                        {loading ? "Saving..." : "Save Boot Text"}
                    </Button>
                </CardContent>
            </Card>

            {/* Code Round */}
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>Round 1: Code Typing</CardTitle>
                        <div className="flex gap-2">
                            <Badge variant="outline">{codeText.split("\n").length} lines</Badge>
                            <Badge variant="outline">{codeText.length} chars</Badge>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-semibold">Code Content</label>
                        <textarea
                            value={codeText}
                            onChange={(e) => setCodeText(e.target.value)}
                            className="w-full h-64 px-3 py-2 bg-muted-background border border-border rounded-lg text-sm font-mono"
                            placeholder="Enter code to type..."
                        />
                    </div>
                    <Button
                        onClick={() => handleSave("code", codeText)}
                        disabled={loading}
                    >
                        {loading ? "Saving..." : "Save Code Content"}
                    </Button>
                </CardContent>
            </Card>

            {/* Error Correction Round */}
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>Round 2: Error Correction Challenge</CardTitle>
                        <Badge variant="outline">Split View</Badge>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-sm font-semibold">Correct Code (Left Side - Reference)</label>
                        <Muted className="mb-2">
                            This is the CORRECT code shown on the left as a reference.
                        </Muted>
                        <div className="flex gap-2 mb-2">
                            <Badge variant="outline">{errorText.split("\n").length} lines</Badge>
                            <Badge variant="outline">{errorText.length} chars</Badge>
                        </div>
                        <textarea
                            value={errorText}
                            onChange={(e) => setErrorText(e.target.value)}
                            className="w-full h-64 px-3 py-2 bg-muted-background border border-border rounded-lg text-sm font-mono"
                            placeholder="Enter the correct code..."
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-semibold">Code with Errors (Right Side - User Fixes This)</label>
                        <Muted className="mb-2">
                            This is the BUGGY code shown on the right that users must fix to match the correct code.
                        </Muted>
                        <div className="flex gap-2 mb-2">
                            <Badge variant="outline">{errorCodeText.split("\n").length} lines</Badge>
                            <Badge variant="outline">{errorCodeText.length} chars</Badge>
                        </div>
                        <textarea
                            value={errorCodeText}
                            onChange={(e) => setErrorCodeText(e.target.value)}
                            className="w-full h-64 px-3 py-2 bg-muted-background border border-border rounded-lg text-sm font-mono"
                            placeholder="Enter the buggy code with errors..."
                        />
                    </div>
                    <div className="flex gap-2">
                        <Button
                            onClick={() => handleSave("error", errorText)}
                            disabled={loading}
                        >
                            {loading ? "Saving..." : "Save Correct Code"}
                        </Button>
                        <Button
                            onClick={() => handleSave("errorCode", errorCodeText)}
                            disabled={loading}
                            variant="outline"
                        >
                            {loading ? "Saving..." : "Save Buggy Code"}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Memory Round */}
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>Round 3: Memory Words</CardTitle>
                        <Badge variant="outline">{memoryWords.split("\n").filter(w => w.trim()).length} words</Badge>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-semibold">Memory Words (one per line)</label>
                        <textarea
                            value={memoryWords}
                            onChange={(e) => setMemoryWords(e.target.value)}
                            className="w-full h-48 px-3 py-2 bg-muted-background border border-border rounded-lg text-sm font-mono"
                            placeholder="JavaScript&#10;TypeScript&#10;MongoDB&#10;..."
                        />
                    </div>
                    <Button
                        onClick={() => handleSave("memory", memoryWords)}
                        disabled={loading}
                    >
                        {loading ? "Saving..." : "Save Memory Words"}
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
