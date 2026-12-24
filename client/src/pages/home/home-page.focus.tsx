import { Timer } from "lucide-react";
import { Link } from "react-router-dom";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { glassCardClass, glassIconClass, glassPillClass } from "@/pages/home/home-page.styles";

import { useFocusClock } from "@/components/focus/use-focus-clock";
const formatTimer = (totalSeconds: number): string => {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
};

export function FocusTimerCard({ storageKey }: { storageKey: string }) {
  const {state, remainingSeconds} = useFocusClock(storageKey);
  const paused = state.hasStarted && !state.isRunning && remainingSeconds > 0;
  return (
    <Card data-session={state.mode} className={glassCardClass}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg"><Timer className={glassIconClass} size={17}/>Pomodoro</CardTitle>
        <CardDescription>{state.mode === "focus" ? "Focus" : "Break"} · {state.isRunning ? "Running" : paused ? "Paused" : "Ready"}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-3xl font-semibold tabular-nums tracking-tight">{formatTimer(remainingSeconds)}</span>
        <Link className={glassPillClass} to={paused ? "/focus?resume=1" : "/focus"}>
          {paused ? "Resume focus" : state.isRunning ? "Open focus" : state.mode === "break" ? "Open break" : "Start focus"}
        </Link>
      </CardContent>
    </Card>
  );
}
