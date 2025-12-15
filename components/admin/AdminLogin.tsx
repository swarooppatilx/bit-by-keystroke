"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { P, Muted } from "@/components/ui/typography";

interface AdminLoginProps {
    onAuthSuccess: () => void;
}

export function AdminLogin({ onAuthSuccess }: AdminLoginProps) {
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);

        try {
            const res = await fetch("/api/admin/auth", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ password }),
            });

            if (!res.ok) {
                const data = await res.json();
                setError(data.error || "Authentication failed");
                return;
            }

            const data = await res.json();
            localStorage.setItem("adminToken", data.token);
            onAuthSuccess();
        } catch {
            setError("Failed to authenticate");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
            <Card className="w-full max-w-md">
                <CardHeader className="text-center space-y-2">
                    <CardTitle>Admin Panel</CardTitle>
                    <Muted>Enter password to access configuration</Muted>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <label htmlFor="password" className="text-sm font-semibold">
                                Password
                            </label>
                            <Input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter admin password"
                                className="bg-muted-background border-border placeholder:text-muted-foreground"
                                disabled={isLoading}
                                autoFocus
                            />
                        </div>

                        {error && (
                            <Card className="border-destructive">
                                <CardContent className="pt-6">
                                    <P className="text-destructive">{error}</P>
                                </CardContent>
                            </Card>
                        )}

                        <Button
                            type="submit"
                            className="w-full"
                            disabled={isLoading || !password}
                        >
                            {isLoading ? "Authenticating..." : "Access Admin Panel"}
                        </Button>

                        <Muted className="text-center text-xs">
                            Default password: admin123
                            <br />
                            Set ADMIN_PASSWORD env variable to change
                        </Muted>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
