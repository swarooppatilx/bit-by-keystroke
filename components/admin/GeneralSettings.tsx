"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { H3, Muted } from "@/components/ui/typography";

interface GeneralSettingsProps {
    competitionStartTime: number;
    competitionEndTime: number;
    copyCasteDisabled: boolean;
    tabSwitchDisqualification: boolean;
    serverSyncInterval: number;
    allowNetworkReconnect: boolean;
    onUpdate: (settings: {
        competitionStartTime: number;
        competitionEndTime: number;
        copyCasteDisabled: boolean;
        tabSwitchDisqualification: boolean;
        serverSyncInterval: number;
        allowNetworkReconnect: boolean;
    }) => void;
}

export function GeneralSettings(props: GeneralSettingsProps) {
    const [settings, setSettings] = useState({
        competitionStartTime: props.competitionStartTime,
        competitionEndTime: props.competitionEndTime,
        copyCasteDisabled: props.copyCasteDisabled,
        tabSwitchDisqualification: props.tabSwitchDisqualification,
        serverSyncInterval: props.serverSyncInterval,
        allowNetworkReconnect: props.allowNetworkReconnect,
    });

    const handleChange = (field: string, value: string | number | boolean) => {
        setSettings((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const handleDateChange = (field: string, value: string) => {
        const date = new Date(value);
        setSettings((prev) => ({
            ...prev,
            [field]: date.getTime(),
        }));
    };

    const formatDateTime = (timestamp: number) => {
        const date = new Date(timestamp);
        return date.toISOString().slice(0, 16);
    };

    const handleSave = () => {
        props.onUpdate(settings);
    };

    const startDate = new Date(settings.competitionStartTime);
    const endDate = new Date(settings.competitionEndTime);
    const duration = Math.round((settings.competitionEndTime - settings.competitionStartTime) / (1000 * 60));

    return (
        <Card>
            <CardHeader>
                <CardTitle>General Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <label className="text-sm font-semibold">Competition Start Time</label>
                    <Input
                        type="datetime-local"
                        value={formatDateTime(settings.competitionStartTime)}
                        onChange={(e) => handleDateChange("competitionStartTime", e.target.value)}
                    />
                    <Muted>{startDate.toLocaleString()}</Muted>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-semibold">Competition End Time</label>
                    <Input
                        type="datetime-local"
                        value={formatDateTime(settings.competitionEndTime)}
                        onChange={(e) => handleDateChange("competitionEndTime", e.target.value)}
                    />
                    <Muted>{endDate.toLocaleString()}</Muted>
                </div>

                <div className="bg-muted-background p-3 rounded-lg">
                    <Muted>Duration: {duration} minutes</Muted>
                </div>

                <div className="border-t pt-4">
                    <H3>Security & Behavior</H3>
                    <div className="space-y-3 mt-3">
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={settings.copyCasteDisabled}
                                onChange={(e) => handleChange("copyCasteDisabled", e.target.checked)}
                                className="rounded"
                            />
                            <span className="text-sm font-semibold">Disable Copy-Paste</span>
                        </label>

                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={settings.tabSwitchDisqualification}
                                onChange={(e) => handleChange("tabSwitchDisqualification", e.target.checked)}
                                className="rounded"
                            />
                            <span className="text-sm font-semibold">Disqualify on Tab Switch</span>
                        </label>

                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={settings.allowNetworkReconnect}
                                onChange={(e) => handleChange("allowNetworkReconnect", e.target.checked)}
                                className="rounded"
                            />
                            <span className="text-sm font-semibold">Allow Network Reconnect</span>
                        </label>
                    </div>
                </div>

                <div className="border-t pt-4">
                    <H3>Performance</H3>
                    <div className="space-y-2 mt-3">
                        <label className="text-sm font-semibold">Server Sync Interval (ms)</label>
                        <Input
                            type="number"
                            value={settings.serverSyncInterval}
                            onChange={(e) => handleChange("serverSyncInterval", parseInt(e.target.value))}
                            placeholder="100"
                        />
                        <Muted>How often clients sync with server (in milliseconds)</Muted>
                    </div>
                </div>

                <Button onClick={handleSave} className="w-full">
                    Save Changes
                </Button>
            </CardContent>
        </Card>
    );
}
