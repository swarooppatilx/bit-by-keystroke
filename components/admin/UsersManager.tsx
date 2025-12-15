"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/components/ui/toast";
import { H3, P, Muted } from "@/components/ui/typography";

interface User {
    id: string;
    name: string;
    prn: string;
    registeredAt: string;
}

export function UsersManager() {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [resetting, setResetting] = useState(false);
    const { addToast } = useToast();

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const res = await fetch("/api/admin/users");
            const data = await res.json();
            if (data.success) {
                setUsers(data.users);
            }
        } catch (error) {
            console.error("Failed to fetch users:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleResetLeaderboard = async () => {
        if (!confirm("Are you sure you want to reset the entire leaderboard? This cannot be undone!")) {
            return;
        }

        setResetting(true);

        try {
            const res = await fetch("/api/admin/leaderboard", {
                method: "DELETE",
            });

            if (!res.ok) throw new Error("Failed to reset");

            addToast({
                title: "Success",
                description: "Leaderboard reset successfully",
                variant: "success",
            });
        } catch (error) {
            console.error("Reset failed:", error);
            addToast({
                title: "Error",
                description: "Failed to reset leaderboard",
                variant: "error",
            });
        } finally {
            setResetting(false);
        }
    };

    if (loading) {
        return <P className="text-muted-foreground">Loading users...</P>;
    }

    return (
        <div className="space-y-6">
            <div>
                <H3>User & Leaderboard Management</H3>
                <Muted>View registered users and manage leaderboard</Muted>
            </div>

            {/* Leaderboard Reset */}
            <Card>
                <CardHeader>
                    <CardTitle>Reset Leaderboard</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <Alert variant="warning">
                        <AlertDescription>
                            This will permanently delete all scores from the leaderboard. User accounts will remain intact.
                        </AlertDescription>
                    </Alert>
                    <Button
                        variant="outline"
                        onClick={handleResetLeaderboard}
                        disabled={resetting}
                        className="border-destructive text-destructive hover:bg-destructive/10"
                    >
                        {resetting ? "Resetting..." : "Reset Leaderboard"}
                    </Button>
                </CardContent>
            </Card>

            <Separator />

            {/* Registered Users */}
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>Registered Users</CardTitle>
                        <Badge variant="outline">{users.length} total</Badge>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                        {users.length === 0 ? (
                            <P className="text-muted-foreground text-center py-8">No users registered yet</P>
                        ) : (
                            <div className="grid gap-2">
                                {users.map((user, idx) => (
                                    <div key={user.id}>
                                        <div className="flex justify-between items-center p-3 bg-muted-background rounded-lg hover:bg-muted-background/80 transition">
                                            <div className="flex items-center gap-3">
                                                <Badge variant="outline" className="font-mono text-xs">
                                                    {idx + 1}
                                                </Badge>
                                                <div>
                                                    <P className="font-semibold">{user.name}</P>
                                                    <Muted>{user.prn}</Muted>
                                                </div>
                                            </div>
                                            <Muted className="text-xs">
                                                {new Date(user.registeredAt).toLocaleDateString()}
                                            </Muted>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
