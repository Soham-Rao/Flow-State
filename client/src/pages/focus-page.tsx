import { useEffect, useMemo } from "react";
import { Pause, Play, RotateCcw, SkipForward, Timer, TrendingUp } from "lucide-react";
import { useSearchParams } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getFocusStorageKey, skipFocusSession, unlockFocusAudio, writeFocusTimerState,
  readFocusTimerState, remainingFocusTime, type StoredFocusTimerState } from "@/lib/focus-timer";
import { useFocusClock } from "@/components/focus/use-focus-clock";
import { glassCardClass, glassSubtleClass, glassInputClass } from "@/pages/home/home-page.styles";
import { useAuthStore } from "@/stores/auth-store";

const PRESET_OPTIONS = [
  { label: "90 / 10 Deep Work", focus: 90, break: 10 },
  { label: "50 / 10 Sustained", focus: 50, break: 10 },
  { label: "25 / 5 Classic", focus: 25, break: 5 }
];

const formatTime = (totalSeconds: number): string => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
};

const formatDuration = (totalSeconds: number): string => {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
};

export function FocusPage(): JSX.Element {
  const user = useAuthStore(state => state.user);
  const key = getFocusStorageKey(user?.id);
  const [params, setParams] = useSearchParams();
  const { state, remainingSeconds } = useFocusClock(key);
  const { mode, focusMinutes, breakMinutes, history, isRunning, hasStarted } = state;
  const totalSeconds = (mode === "focus" ? focusMinutes : breakMinutes) * 60;
  const progress = Math.min(1, Math.max(0, 1 - remainingSeconds / totalSeconds));
  const modeLabel = mode === "focus" ? "Focus" : "Break";
  const nextModeLabel = mode === "focus" ? "Break" : "Focus";

  useEffect(() => {
    if (params.get("resume") !== "1") return;
    const current = readFocusTimerState(key);
    if (current?.hasStarted && !current.isRunning && current.remainingSeconds > 0) {
      unlockFocusAudio();
      writeFocusTimerState(key, { ...current, isRunning: true, updatedAt: Date.now() });
    }
    const next = new URLSearchParams(params);
    next.delete("resume");
    setParams(next, { replace: true });
  }, [key, params, setParams]);

  function save(changes: Partial<StoredFocusTimerState>) {
    writeFocusTimerState(key, { ...state, ...changes, updatedAt: Date.now() });
  }

  function handlePreset(focus: number, rest: number) {
    save({ focusMinutes: focus, breakMinutes: rest, hasStarted: false,
      remainingSeconds: (mode === "focus" ? focus : rest) * 60 });
  }

  function toggle() {
    unlockFocusAudio();
    if ("Notification" in window && Notification.permission === "default") void Notification.requestPermission();
    const left = remainingFocusTime(state);
    if (isRunning && !left) return;
    save({ isRunning: !isRunning, hasStarted: true, remainingSeconds: left || totalSeconds });
  }

  function skip() {
    unlockFocusAudio();
    writeFocusTimerState(key, skipFocusSession(readFocusTimerState(key) ?? state));
  }

  const stats = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now);
    const day = weekStart.getDay();
    const diff = day === 0 ? 6 : day - 1;
    weekStart.setDate(weekStart.getDate() - diff);
    weekStart.setHours(0, 0, 0, 0);

    let todayFocusSeconds = 0;
    let weekFocusSeconds = 0;
    let totalFocusSeconds = 0;
    let focusSessions = 0;

    for (const entry of history) {
      if (entry.mode !== "focus") continue;
      focusSessions += 1;
      totalFocusSeconds += entry.durationSeconds;
      const entryDate = new Date(entry.completedAt);
      if (entryDate >= todayStart) {
        todayFocusSeconds += entry.durationSeconds;
      }
      if (entryDate >= weekStart) {
        weekFocusSeconds += entry.durationSeconds;
      }
    }

    return {
      focusSessions,
      totalFocusSeconds,
      todayFocusSeconds,
      weekFocusSeconds
    };
  }, [history]);

  const ringStyle = {
    background: `conic-gradient(hsl(var(--fs-action)) ${progress * 360}deg, hsl(var(--fs-divider)) 0deg)`
  };

  return (
    <div data-fs-surface="canvas" className="fs-workbench">
      <h1 className="mb-5 text-2xl font-semibold tracking-tight">Focus mode</h1>
      <div className="grid items-start gap-5 xl:grid-cols-[1.15fr_1fr]">
        <section data-session={mode} data-fs-surface="glass" className="rounded-2xl border border-fs-divider px-3 py-8 text-center xl:sticky xl:top-20">
          <h2 className="text-lg font-semibold">{modeLabel} session</h2>
          <p className="mt-1 text-sm text-fs-muted">{isRunning ? "Running" : hasStarted ? "Paused" : "Ready"}</p>
          <div className="focus-dial relative mx-auto my-7 aspect-square w-full max-w-[18rem] rounded-full" style={ringStyle}>
            <div className="absolute inset-2 grid place-content-center rounded-full bg-fs-reading">
              <span role="timer" className="text-5xl font-semibold tabular-nums tracking-tight sm:text-6xl">{formatTime(remainingSeconds)}</span>
              <span className="mt-2 text-sm text-fs-muted">{modeLabel} time left</span>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button material onClick={toggle} className="gap-2">
              {isRunning ? <Pause size={16}/> : <Play size={16}/>}{isRunning ? "Pause" : hasStarted ? "Resume" : "Start"}
            </Button>
            <Button material variant="secondary" className="gap-2" onClick={() => {
              unlockFocusAudio();
              save({ remainingSeconds: totalSeconds, hasStarted: false, isRunning: false });
            }}><RotateCcw size={16}/>Reset</Button>
            <Button material variant="ghost" className="gap-2" onClick={skip}><SkipForward size={16}/>Skip to {nextModeLabel}</Button>
          </div>
          <p className="mt-5 text-sm text-fs-muted">Next up · {nextModeLabel} · {mode === "focus" ? breakMinutes : focusMinutes} minutes</p>
        </section>

        <div className="space-y-6">
          <Card className={glassCardClass}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Timer className="h-4 w-4" />
                Session settings
              </CardTitle>
              <CardDescription>Default is 90/10. Adjust when paused.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Presets
                </p>
                <div className="flex flex-wrap gap-2">
                  {PRESET_OPTIONS.map((preset) => (
                    <Button material
                      key={preset.label}
                      aria-pressed={focusMinutes === preset.focus && breakMinutes === preset.break}
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handlePreset(preset.focus, preset.break)}
                      disabled={isRunning}
                    >
                      {preset.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 grid-cols-2">
                <label className="space-y-2 text-sm font-medium">
                  Focus minutes
                  <Input
                    className={glassInputClass}
                    type="number"
                    min={10}
                    max={180}
                    value={focusMinutes}
                    disabled={isRunning}
                    onChange={(event) => {
                      const next = Number(event.target.value);
                      if (!Number.isNaN(next) && next > 0) {
                        handlePreset(next, breakMinutes);
                      }
                    }}
                  />
                </label>
                <label className="space-y-2 text-sm font-medium">
                  Break minutes
                  <Input
                    className={glassInputClass}
                    type="number"
                    min={5}
                    max={60}
                    value={breakMinutes}
                    disabled={isRunning}
                    onChange={(event) => {
                      const next = Number(event.target.value);
                      if (!Number.isNaN(next) && next > 0) {
                        handlePreset(focusMinutes, next);
                      }
                    }}
                  />
                </label>
              </div>
              {isRunning && (
                <p className="text-xs text-muted-foreground">
                  Pause the timer to edit session lengths.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className={glassCardClass}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <TrendingUp className="h-4 w-4" />
                Focus stats
              </CardTitle>
              <CardDescription>Personal history is stored locally.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 grid-cols-2">
                <div className={`rounded-lg p-3 ${glassSubtleClass}`}>
                  <p className="text-xs text-muted-foreground">Today</p>
                  <p className="text-xl font-semibold">{formatDuration(stats.todayFocusSeconds)}</p>
                </div>
                <div className={`rounded-lg p-3 ${glassSubtleClass}`}>
                  <p className="text-xs text-muted-foreground">This week</p>
                  <p className="text-xl font-semibold">{formatDuration(stats.weekFocusSeconds)}</p>
                </div>
                <div className={`rounded-lg p-3 ${glassSubtleClass}`}>
                  <p className="text-xs text-muted-foreground">Total focus</p>
                  <p className="text-xl font-semibold">{formatDuration(stats.totalFocusSeconds)}</p>
                </div>
                <div className={`rounded-lg p-3 ${glassSubtleClass}`}>
                  <p className="text-xs text-muted-foreground">Focus sessions</p>
                  <p className="text-xl font-semibold">{stats.focusSessions}</p>
                </div>
              </div>

              <div className={`rounded-lg p-3 ${glassSubtleClass}`}>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Recent sessions
                </p>
                <div className="mt-3 space-y-2">
                  {history.slice(0, 6).map((entry) => (
                    <div
                      key={entry.id}
                      className={`flex items-center justify-between rounded-md px-3 py-2 text-xs ${glassSubtleClass}`}
                    >
                      <div>
                        <p className="font-semibold capitalize">{entry.mode}</p>
                        <p className="text-muted-foreground">
                          {new Date(entry.completedAt).toLocaleString()}
                        </p>
                      </div>
                      <span className="font-semibold">{formatDuration(entry.durationSeconds)}</span>
                    </div>
                  ))}
                  {history.length === 0 && (
                    <p className="text-xs text-muted-foreground">
                      Complete a focus session to start tracking history.
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
