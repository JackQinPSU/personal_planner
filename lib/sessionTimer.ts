// Stopwatch for the Quick Log. Stored as timestamps rather than a running count,
// so it stays exact when the tab is throttled in the background, reloaded, or
// moved into the pinned window. All times are epoch milliseconds.

export interface TimerState {
  startedAt: number;
  // Total time spent paused before the current pause (if any)
  pausedMs: number;
  // Set while paused
  pausedAt: number | null;
}

export function startTimer(now: number): TimerState {
  return { startedAt: now, pausedMs: 0, pausedAt: null };
}

export function pauseTimer(t: TimerState, now: number): TimerState {
  return t.pausedAt === null ? { ...t, pausedAt: now } : t;
}

export function resumeTimer(t: TimerState, now: number): TimerState {
  if (t.pausedAt === null) return t;
  return { ...t, pausedMs: t.pausedMs + Math.max(0, now - t.pausedAt), pausedAt: null };
}

// Time actually worked: wall time since start, minus pauses
export function elapsedMs(t: TimerState, now: number): number {
  return Math.max(0, (t.pausedAt ?? now) - t.startedAt - t.pausedMs);
}

// What gets logged. Stopping while paused ends the session when the pause began,
// so a forgotten pause doesn't stretch the end time.
export function finishTimer(t: TimerState, now: number) {
  const end = t.pausedAt ?? now;
  return {
    startedAt: new Date(t.startedAt),
    endedAt: new Date(end),
    durationMinutes: Math.max(1, Math.round(elapsedMs(t, now) / 60000)),
  };
}

// 42:07 under an hour, 1:02:03 after
export function formatClock(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(h > 0 ? 2 : 1, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function isTimerState(value: unknown): value is TimerState {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.startedAt === "number" &&
    typeof v.pausedMs === "number" &&
    (v.pausedAt === null || typeof v.pausedAt === "number")
  );
}

// "HH:mm" of a Date in local time, for <input type="time">
export function toTimeInput(d: Date): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

// Turns "HH:mm" start/end on a given local day into Dates. An end earlier than
// the start means the session ran past midnight.
export function timesOnDay(day: Date, start: string, end: string): { startedAt: Date; endedAt: Date } {
  const at = (hhmm: string) => {
    const [h, m] = hhmm.split(":").map(Number);
    const d = new Date(day);
    d.setHours(h, m, 0, 0);
    return d;
  };
  const startedAt = at(start);
  const endedAt = at(end);
  if (endedAt < startedAt) endedAt.setDate(endedAt.getDate() + 1);
  return { startedAt, endedAt };
}
