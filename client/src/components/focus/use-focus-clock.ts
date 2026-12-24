import { useEffect, useState } from "react";
import { DEFAULT_FOCUS_MINUTES, DEFAULT_BREAK_MINUTES, FOCUS_STATE_CHANGED_EVENT,
  readFocusTimerState, remainingFocusTime, type StoredFocusTimerState } from "@/lib/focus-timer";

function read(key: string): StoredFocusTimerState {
  return readFocusTimerState(key) ?? {
    mode: "focus", focusMinutes: DEFAULT_FOCUS_MINUTES, breakMinutes: DEFAULT_BREAK_MINUTES,
    remainingSeconds: DEFAULT_FOCUS_MINUTES * 60, isRunning: false, hasStarted: false, history: [], updatedAt: 0
  };
}

// Only commands and the shell alarm manager persist state. Painting a clock never writes.
export function useFocusClock(key: string) {
  const [state, setState] = useState(() => read(key));
  const [, tick] = useState(0);
  useEffect(() => {
    const refresh = () => setState(read(key));
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener(FOCUS_STATE_CHANGED_EVENT, refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(FOCUS_STATE_CHANGED_EVENT, refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [key]);
  useEffect(() => {
    if (!state.isRunning) return;
    const id = window.setInterval(() => tick(value => value + 1), 500);
    return () => window.clearInterval(id);
  }, [state.isRunning]);
  return { state, remainingSeconds: remainingFocusTime(state) };
}
