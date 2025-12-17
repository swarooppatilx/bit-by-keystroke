"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { H1, H2, P, Muted } from "@/components/ui/typography";
import { useToast } from "@/components/ui/toast";
import { RoundEditor } from "@/components/admin/RoundEditor";
import { GeneralSettings } from "@/components/admin/GeneralSettings";
import { ContentEditor } from "@/components/admin/ContentEditor";
import { UsersManager } from "@/components/admin/UsersManager";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { RoundConfig, GameConfig } from "@/models/Admin";

export default function AdminPage() {
    const [config, setConfig] = useState<GameConfig | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<"general" | "rounds" | "content" | "users">("general");
    const [activeRound, setActiveRound] = useState(0);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const { addToast } = useToast();

    useEffect(() => {
        const token = localStorage.getItem("adminToken");
        if (!token) {
            setCheckingAuth(false);
            return;
        }

        setIsAuthenticated(true);
        setCheckingAuth(false);
        fetchConfig();
    }, []);

    const fetchConfig = async () => {
        try {
            const res = await fetch("/api/admin/config");
            if (!res.ok) throw new Error("Failed to fetch config");
            const data = await res.json();
            setConfig(data);
        } catch (error) {
            console.error("Failed to fetch config:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSaveConfig = async (updatedConfig: Partial<GameConfig>) => {
        if (!config) return;

        try {
            const res = await fetch("/api/admin/config", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...config, ...updatedConfig }),
            });

            if (!res.ok) throw new Error("Failed to save config");

            const updated = await res.json();
            setConfig(updated);
            addToast({
                title: "Success",
                description: "Configuration saved successfully",
                variant: "success",
            });
        } catch (error) {
            console.error("Failed to save config:", error);
            addToast({
                title: "Error",
                description: "Failed to save configuration",
                variant: "error",
            });
        }
    };

    const handleRoundUpdate = (roundIndex: number, updatedRound: RoundConfig) => {
        if (!config) return;

        const newRoundConfigs = [...config.roundConfigs];
        newRoundConfigs[roundIndex] = updatedRound;

        handleSaveConfig({ roundConfigs: newRoundConfigs });
    };

    const handleGeneralSettingsUpdate = (settings: {
        competitionStartTime: number;
        competitionEndTime: number;
        copyCasteDisabled: boolean;
        tabSwitchDisqualification: boolean;
        serverSyncInterval: number;
        allowNetworkReconnect: boolean;
        memoryOrderMatters: boolean;
        errorFixingIgnoreWhitespace: boolean;
    }) => {
        handleSaveConfig(settings);
    };

    const handleLogout = () => {
        localStorage.removeItem("adminToken");
        setIsAuthenticated(false);
        setConfig(null);
    };

    if (checkingAuth) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <P className="text-muted-foreground">Checking authentication...</P>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <AdminLogin onAuthSuccess={() => {
            setIsAuthenticated(true);
            fetchConfig();
        }} />;
    }

    if (isLoading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <P className="text-muted-foreground">Loading admin panel...</P>
            </div>
        );
    }

    if (!config) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <P className="text-destructive">Failed to load configuration</P>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background">
            {/* Header */}
            <div className="border-b bg-background">
                <div className="max-w-6xl mx-auto px-4 py-6 flex justify-between items-center">
                    <div>
                        <H1>Admin Panel</H1>
                        <Muted>Manage competition configuration</Muted>
                    </div>
                    <Button
                        variant="outline"
                        onClick={handleLogout}
                    >
                        Logout
                    </Button>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
                {/* Tabs */}
                <div className="flex gap-4 border-b">
                    <button
                        onClick={() => setActiveTab("general")}
                        className={`pb-3 px-1 text-sm font-semibold transition ${activeTab === "general"
                            ? "border-b-2 border-foreground text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                            }`}
                    >
                        General Settings
                    </button>
                    <button
                        onClick={() => setActiveTab("rounds")}
                        className={`pb-3 px-1 text-sm font-semibold transition ${activeTab === "rounds"
                            ? "border-b-2 border-foreground text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                            }`}
                    >
                        Round Configuration
                    </button>
                    <button
                        onClick={() => setActiveTab("content")}
                        className={`pb-3 px-1 text-sm font-semibold transition ${activeTab === "content"
                            ? "border-b-2 border-foreground text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                            }`}
                    >
                        Content Management
                    </button>
                    <button
                        onClick={() => setActiveTab("users")}
                        className={`pb-3 px-1 text-sm font-semibold transition ${activeTab === "users"
                            ? "border-b-2 border-foreground text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                            }`}
                    >
                        Users & Leaderboard
                    </button>
                </div>

                {/* General Settings Tab */}
                {activeTab === "general" && (
                    <div className="space-y-6">
                        <GeneralSettings
                            competitionStartTime={config.competitionStartTime}
                            competitionEndTime={config.competitionEndTime}
                            copyCasteDisabled={config.copyCasteDisabled}
                            tabSwitchDisqualification={config.tabSwitchDisqualification}
                            serverSyncInterval={config.serverSyncInterval}
                            allowNetworkReconnect={config.allowNetworkReconnect}
                            memoryOrderMatters={config.memoryOrderMatters ?? false}
                            errorFixingIgnoreWhitespace={config.errorFixingIgnoreWhitespace ?? false}
                            onUpdate={handleGeneralSettingsUpdate}
                        />
                    </div>
                )}

                {/* Rounds Tab */}
                {activeTab === "rounds" && (
                    <div className="space-y-6">
                        <div>
                            <H2>Round Configuration</H2>
                            <Muted>Select a round to configure</Muted>
                        </div>

                        {/* Round Subtabs */}
                        <div className="flex gap-2 border-b">
                            {config.roundConfigs.map((round, idx) => (
                                <button
                                    key={round.roundNumber}
                                    onClick={() => setActiveRound(idx)}
                                    className={`pb-2 px-3 text-sm font-semibold transition ${activeRound === idx
                                        ? "border-b-2 border-foreground text-foreground"
                                        : "text-muted-foreground hover:text-foreground"
                                        }`}
                                >
                                    Round {round.roundNumber}
                                </button>
                            ))}
                        </div>

                        {/* Active Round Editor */}
                        <RoundEditor
                            key={`round-${activeRound}-${config.roundConfigs[activeRound].roundNumber}`}
                            round={config.roundConfigs[activeRound]}
                            onUpdate={(updatedRound) => handleRoundUpdate(activeRound, updatedRound)}
                        />
                    </div>
                )}

                {/* Content Tab */}
                {activeTab === "content" && (
                    <ContentEditor onUpdate={fetchConfig} />
                )}

                {/* Users Tab */}
                {activeTab === "users" && (
                    <UsersManager />
                )}

                {/* Configuration Summary */}
                <Card>
                    <CardHeader>
                        <CardTitle>Configuration Summary</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                            <div className="space-y-2">
                                <Muted>Total Rounds</Muted>
                                <P className="text-2xl font-semibold">{config.maxRounds}</P>
                            </div>
                            <div className="space-y-2">
                                <Muted>Total Duration</Muted>
                                <P className="text-2xl font-semibold">
                                    {Math.round((config.competitionEndTime - config.competitionStartTime) / (1000 * 60))} min
                                </P>
                            </div>
                            <div className="space-y-2">
                                <Muted>Copy-Paste Disabled</Muted>
                                <P className="text-2xl font-semibold">
                                    {config.copyCasteDisabled ? "Yes" : "No"}
                                </P>
                            </div>
                            <div className="space-y-2">
                                <Muted>Tab Switch Penalty</Muted>
                                <P className="text-2xl font-semibold">
                                    {config.tabSwitchDisqualification ? "Disqualify" : "None"}
                                </P>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
