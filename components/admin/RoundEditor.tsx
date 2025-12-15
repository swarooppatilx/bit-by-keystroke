"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { H3, Muted } from "@/components/ui/typography";
import { RoundConfig } from "@/models/Admin";

interface RoundEditorProps {
    round: RoundConfig;
    onUpdate: (round: RoundConfig) => void;
}

export function RoundEditor({ round, onUpdate }: RoundEditorProps) {
    const [localRound, setLocalRound] = useState(round);

    // Sync local state when round prop changes
    useEffect(() => {
        setLocalRound(round);
    }, [round]);

    const handleChange = (field: string, value: string | number) => {
        setLocalRound((prev) => ({
            ...prev,
            [field]: field === "durationMs" ? parseInt(value as string) * 60000 : value,
        }));
    };

    const handleScoringChange = (field: string, value: number) => {
        setLocalRound((prev) => ({
            ...prev,
            scoringFormula: {
                ...prev.scoringFormula,
                [field]: value,
            },
        }));
    };

    const handleSave = () => {
        onUpdate(localRound);
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>{localRound.roundName}</CardTitle>
                <Muted>Round {localRound.roundNumber} Configuration</Muted>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Basic Info - Grid Layout */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label className="text-sm font-semibold">Round Name</label>
                        <Input
                            value={localRound.roundName}
                            onChange={(e) => handleChange("roundName", e.target.value)}
                            placeholder="Round name"
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-semibold">Duration (minutes)</label>
                        <Input
                            type="number"
                            value={Math.round(localRound.durationMs / 60000)}
                            onChange={(e) => setLocalRound((prev) => ({
                                ...prev,
                                durationMs: parseInt(e.target.value) * 60000
                            }))}
                            placeholder="15"
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-semibold">Description</label>
                    <textarea
                        value={localRound.description}
                        onChange={(e) => handleChange("description", e.target.value)}
                        className="w-full px-3 py-2 bg-muted-background border border-border rounded-lg text-sm"
                        placeholder="Round description"
                        rows={2}
                    />
                </div>

                {/* Scoring Formula - Compact Grid */}
                <div className="border-t pt-4">
                    <H3 className="mb-3">Scoring Formula</H3>
                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold">WPM Weight</label>
                            <Input
                                type="number"
                                step="0.1"
                                value={localRound.scoringFormula.wpmWeight}
                                onChange={(e) => handleScoringChange("wpmWeight", parseFloat(e.target.value))}
                                placeholder="0.5"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold">Accuracy Weight</label>
                            <Input
                                type="number"
                                step="0.1"
                                value={localRound.scoringFormula.accuracyWeight}
                                onChange={(e) => handleScoringChange("accuracyWeight", parseFloat(e.target.value))}
                                placeholder="0.5"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold">Speed Bonus %</label>
                            <Input
                                type="number"
                                step="0.5"
                                value={localRound.scoringFormula.speedBonusMax}
                                onChange={(e) => handleScoringChange("speedBonusMax", parseFloat(e.target.value))}
                                placeholder="10"
                            />
                        </div>
                    </div>
                </div>

                <Button onClick={handleSave} className="w-full">
                    Save Round {localRound.roundNumber} Configuration
                </Button>
            </CardContent>
        </Card>
    );
}
