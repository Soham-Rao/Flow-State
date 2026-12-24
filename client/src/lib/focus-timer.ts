export type SessionMode = "focus" | "break";

export interface FocusSessionEntry {
  id: string;
  mode: SessionMode;
  durationSeconds: number;
  completedAt: string;
}

export interface StoredFocusTimerState {
  focusMinutes: number;
  breakMinutes: number;
  mode: SessionMode;
  remainingSeconds: number;
  isRunning: boolean;
  hasStarted: boolean;
  history: FocusSessionEntry[];
  updatedAt: number;
}

export interface FocusCompletion {
  fromMode: SessionMode;
  nextMode: SessionMode;
  nextState: StoredFocusTimerState;
}

export const DEFAULT_FOCUS_MINUTES = 90;
export const DEFAULT_BREAK_MINUTES = 10;
export const FOCUS_STATE_CHANGED_EVENT = "flowstate:focus-state-changed";

let audioContext: AudioContext | null = null;
let audioUnlocked = false;

export function getFocusStorageKey(userId: string | undefined | null): string {
  return userId ? `flowstate:focus:${userId}` : "flowstate:focus:guest";
}

export function createFocusId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `session_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export function normalizeFocusTimerState(raw: string | null): StoredFocusTimerState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredFocusTimerState>;
    const focusMinutes =
      typeof parsed.focusMinutes === "number" && parsed.focusMinutes > 0
        ? parsed.focusMinutes
        : DEFAULT_FOCUS_MINUTES;
    const breakMinutes =
      typeof parsed.breakMinutes === "number" && parsed.breakMinutes > 0
        ? parsed.breakMinutes
        : DEFAULT_BREAK_MINUTES;
    const mode: SessionMode = parsed.mode === "break" ? "break" : "focus";
    const totalSeconds = (mode === "focus" ? focusMinutes : breakMinutes) * 60;
    const remainingSeconds = typeof parsed.remainingSeconds === "number"
      ? Math.max(0, Math.floor(parsed.remainingSeconds))
      : totalSeconds;
    const history = Array.isArray(parsed.history)
      ? parsed.history.map(entry => {
          const legacy = entry as FocusSessionEntry & { durationMinutes?: number };
          return typeof legacy?.durationMinutes === "number" && legacy.durationSeconds == null
            ? { ...legacy, durationSeconds: Math.round(legacy.durationMinutes * 60) } : entry;
        }).filter((entry): entry is FocusSessionEntry =>
          Boolean(entry?.id) &&
          (entry.mode === "focus" || entry.mode === "break") &&
          typeof entry.durationSeconds === "number" &&
          entry.durationSeconds > 0 &&
          typeof entry.completedAt === "string"
        )
      : [];

    return {
      focusMinutes,
      breakMinutes,
      mode,
      remainingSeconds,
      isRunning: Boolean(parsed.isRunning && remainingSeconds > 0),
      hasStarted: parsed.hasStarted ?? Boolean(parsed.isRunning || remainingSeconds < totalSeconds),
      history,
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now()
    };
  } catch {
    return null;
  }
}

export function readFocusTimerState(storageKey: string): StoredFocusTimerState | null {
  if (typeof window === "undefined") return null;
  return normalizeFocusTimerState(window.localStorage.getItem(storageKey));
}

export function writeFocusTimerState(storageKey: string, state: StoredFocusTimerState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(storageKey, JSON.stringify(state));
  window.dispatchEvent(new CustomEvent(FOCUS_STATE_CHANGED_EVENT));
}

export function completeFocusTimerSession(state: StoredFocusTimerState, completedAt = new Date()): FocusCompletion {
  const fromMode = state.mode;
  const nextMode: SessionMode = fromMode === "focus" ? "break" : "focus";
  const totalSeconds = (fromMode === "focus" ? state.focusMinutes : state.breakMinutes) * 60;
  const elapsedSeconds = Math.max(0, totalSeconds);
  const nextRemaining = (nextMode === "focus" ? state.focusMinutes : state.breakMinutes) * 60;
  const entry: FocusSessionEntry = {
    id: createFocusId(),
    mode: fromMode,
    durationSeconds: elapsedSeconds,
    completedAt: completedAt.toISOString()
  };

  return {
    fromMode,
    nextMode,
    nextState: {
      ...state,
      mode: nextMode,
      remainingSeconds: nextRemaining,
      isRunning: false,
      hasStarted: false,
      history: [entry, ...state.history].slice(0, 200),
      updatedAt: Date.now()
    }
  };
}

function getAudioContext(): AudioContext | null {
  if (audioContext) return audioContext;
  if (typeof window === "undefined") return null;
  const AudioContextCtor = window.AudioContext;
  if (!AudioContextCtor) return null;
  audioContext = new AudioContextCtor();
  return audioContext;
}

export function isFocusAudioUnlocked(): boolean {
  return audioUnlocked;
}

let chime: Promise<AudioBuffer> | undefined;
let activeChime: AudioBufferSourceNode | undefined;
let generation = 0;

function loadChime(context: AudioContext) {
  return chime ??= fetch("/focus-chime.wav")
    .then(response => response.arrayBuffer())
    .then(bytes => context.decodeAudioData(bytes));
}

export function unlockFocusAudio(): void {
  const context = getAudioContext();
  if (!context) return;
  if (context.state === "suspended") void context.resume();
  audioUnlocked = true;
  void loadChime(context).catch(() => { chime = undefined; });
}

export function stopFocusChime(): void {
  generation++;
  activeChime?.stop();
  activeChime = undefined;
}

export function playFocusChime(): void {
  const context = getAudioContext();
  if (!context) return;
  stopFocusChime();
  const request = generation;
  if (context.state === "suspended") void context.resume();
  void loadChime(context).then(buffer => {
    if (request !== generation) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.start();
    activeChime = source;
  }).catch(() => { chime = undefined; });
}

export function skipFocusSession(state: StoredFocusTimerState): StoredFocusTimerState {
  const total = (state.mode === "focus" ? state.focusMinutes : state.breakMinutes) * 60;
  const spent = state.hasStarted ? Math.max(0, total - remainingFocusTime(state)) : 0;
  const { nextState } = completeFocusTimerSession(state);
  if (!spent) return { ...nextState, history: state.history };
  nextState.history[0].durationSeconds = spent;
  return nextState;
}

export function remainingFocusTime(state: StoredFocusTimerState): number {
  if (!state.isRunning) return state.remainingSeconds;
  const elapsed = Math.max(0, Math.floor((Date.now() - state.updatedAt) / 1000));
  return Math.max(0, state.remainingSeconds - elapsed);
}

// Re-read inside the origin-wide lock so a second tab observes the completed session.
export function finishExpiredFocus(key: string, notify: (from: SessionMode, next: SessionMode) => void) {
  const finish = () => {
    const current = readFocusTimerState(key);
    if (!current?.isRunning || remainingFocusTime(current) > 0) return;
    const completion = completeFocusTimerSession(current);
    writeFocusTimerState(key, completion.nextState);
    notify(completion.fromMode, completion.nextMode);
  };
  if (navigator.locks) return navigator.locks.request(key, finish);
  finish();
}
