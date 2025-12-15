"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { H1, H2, H3, P, Muted } from "@/components/ui/typography";
import { ServerTimer } from "@/components/ServerTimer";

export default function Home() {
  const router = useRouter();
  const [time, setTime] = useState<string>("Loading...");
  const [showRulebook, setShowRulebook] = useState(true);
  const [canStartCompetition, setCanStartCompetition] = useState(false);

  // Initialize user from localStorage synchronously to avoid setState in effect
  const [user] = useState<{ id: string; name: string; prn: string } | null>(() => {
    if (typeof window === "undefined") return null;

    try {
      const userData = localStorage.getItem("user");
      return userData ? JSON.parse(userData) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    // Redirect if not authenticated
    if (!user) {
      router.push("/login");
    }
  }, [user, router]);

  const handleTimeUpdate = (serverTime: number) => {
    const hour = new Date(serverTime).getHours();
    const minute = new Date(serverTime).getMinutes();
    const second = new Date(serverTime).getSeconds();

    setTime(
      `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}`
    );

    // Check if it's 11:00 AM or later
    setCanStartCompetition(hour >= 11);
  };

  const handleStartCompetition = () => {
    if (canStartCompetition) {
      router.push("/competition");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    localStorage.removeItem("user");
    router.push("/login");
  };

  const RULEBOOK_CONTENT = [
    {
      title: "Overview",
      content:
        "Bit-by-Keystroke is a four-round typing competition designed to test your speed, accuracy, memory, and debugging skills. Each round has unique challenges and scoring mechanisms.",
    },
    {
      title: "Round 0: Boot-Up (15 minutes)",
      content:
        "This is your warm-up round. Type freely to familiarize yourself with the interface and keyboard synchronization. No score is recorded, but metrics are displayed for your reference.",
    },
    {
      title: "Round 1: Code Typing (15 minutes)",
      content:
        "You will be presented with a code snippet. Type it exactly as shown, including all whitespace, indentation, and special characters. Your score is based on words per minute (WPM) and accuracy. Time remaining provides a 0-30% bonus.",
    },
    {
      title: "Round 2: Error Fixing (15 minutes)",
      content:
        "A buggy code snippet is displayed. You must type the corrected version exactly. Accuracy is heavily weighted (80%). Speed has a minor impact (20%). Time remaining provides a 0-10% bonus.",
    },
    {
      title: "Round 3: Memory Typing (15 minutes total)",
      content:
        "Phase A (30s): Memorize the displayed words. Phase B (14m 30s): Type the words you remember. Score is based on: correct words recalled (50%), accuracy (30%), and typing speed (20%).",
    },
    {
      title: "Scoring & Leaderboard",
      content:
        "Your final score is the sum of Rounds 1, 2, and 3. Results are displayed on a global leaderboard ranked by total score. Higher WPM and accuracy result in higher scores.",
    },
    {
      title: "Important Rules",
      content:
        "1. All timing is server-synchronized to prevent cheating. 2. Switching tabs or minimizing the window may disqualify you. 3. You cannot pause or resume a round once started. 4. Copy-paste is disabled. 5. Network disconnections will result in automatic submission of your current progress.",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 p-8">
      <Dialog open={showRulebook} onOpenChange={setShowRulebook}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-3xl">Rulebook & Guidelines</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 pr-4">
            {RULEBOOK_CONTENT.map((section, idx) => (
              <div key={idx} className="space-y-2">
                <H3>{section.title}</H3>
                <P className="text-slate-400">{section.content}</P>
              </div>
            ))}
            <div className="pt-4 border-t border-slate-700">
              <Button
                onClick={() => setShowRulebook(false)}
                className="w-full"
              >
                I Understand, Let&apos;s Begin
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex justify-between items-center">
          <H1>Bit-by-Keystroke</H1>
          <div className="flex gap-4 items-center">
            <ServerTimer onTimeUpdate={handleTimeUpdate} />
            <Button variant="outline" onClick={handleLogout}>
              Logout
            </Button>
          </div>
        </div>

        {/* Welcome Card */}
        {user && (
          <Card>
            <CardContent className="pt-6">
              <P>Welcome, <span className="font-semibold">{user.name}</span> ({user.prn})</P>
              <Muted className="mt-2">
                You are logged in and ready to compete. Read the rulebook carefully before starting.
              </Muted>
            </CardContent>
          </Card>
        )}

        {/* Countdown */}
        <Card>
          <CardContent className="pt-6 text-center space-y-4">
            <H2 className="border-0">Current Time</H2>
            <p className="text-6xl font-mono font-bold text-slate-50">{time}</p>
            <Muted>
              {canStartCompetition
                ? "✓ Competition is live! You can start now."
                : "⏳ Competition starts at 11:00 AM"}
            </Muted>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-4">
          <Button
            onClick={() => setShowRulebook(true)}
            variant="outline"
            className="flex-1"
          >
            View Rulebook
          </Button>
          <Button
            onClick={handleStartCompetition}
            disabled={!canStartCompetition}
            className="flex-1"
            size="lg"
          >
            {canStartCompetition ? "Start Competition" : "Waiting for 11:00 AM"}
          </Button>
        </div>

        {/* Additional Info */}
        <Card className="bg-slate-900">
          <CardContent className="pt-6 space-y-2">
            <H3>Competition Schedule</H3>
            <ul className="space-y-2 text-slate-400">
              <li>• Round 0 (Boot-Up): 0-15 minutes</li>
              <li>• Round 1 (Code Typing): 15-30 minutes</li>
              <li>• Round 2 (Error Fixing): 30-45 minutes</li>
              <li>• Round 3 (Memory): 45-60 minutes</li>
              <li>• Leaderboard Display: After completion</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
