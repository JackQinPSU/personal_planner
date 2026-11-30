"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Square } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { elapsedMs, formatClock, TimerState, toTimeInput } from "@/lib/sessionTimer";
import { formatDuration } from "@/components/ledger/QuickAddEntry";
import { cn } from "@/lib/cn";

export function TimerControls({
  timer,
  canLog,
  submitting,
  onStart,
  onPause,
  onResume,
  onStop,
  onDiscard,
}: {
  timer: TimerState | null;
  canLog: boolean;
  submitting: boolean;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onDiscard: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Tick on the window that shows the clock. When pinned, that's the
  // picture-in-picture window; the main tab's timers get throttled while it's
  // hidden. The value shown is always computed from timestamps, so ticking
  // only affects how often the display refreshes.
  const active = timer !== null;
  useEffect(() => {
    if (!active) return;
    const win = ref.current?.ownerDocument.defaultView ?? window;
    const tick = () => setNow(Date.now());
    tick();
    const id = win.setInterval(tick, 1000);
    return () => win.clearInterval(id);
  }, [active]);

  useEffect(() => {
    if (!confirmDiscard) return;
    const id = setTimeout(() => setConfirmDiscard(false), 3000);
    return () => clearTimeout(id);
  }, [confirmDiscard]);

  const running = timer !== null && timer.pausedAt === null;
  const paused = timer !== null && timer.pausedAt !== null;
  const shown = timer ? elapsedMs(timer, now) : 0;
  const pausedMinutes = timer
    ? Math.floor((timer.pausedMs + (timer.pausedAt !== null ? Math.max(0, now - timer.pausedAt) : 0)) / 60000)
    : 0;

  return (
    <div ref={ref} className="mt-2.5 rounded border border-edge-mid bg-inset px-3 py-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <span
          className={cn(
            "font-mono text-[26px] font-semibold leading-none tabular-nums",
            running ? "text-flame-light" : paused ? "text-muted" : "text-faint"
          )}
        >
          {formatClock(shown)}
        </span>
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-dim">
          {timer
            ? `${paused ? "Paused · " : ""}from ${toTimeInput(new Date(timer.startedAt))}${
                pausedMinutes > 0 ? ` · ${formatDuration(pausedMinutes)} paused` : ""
              }`
            : "Not running"}
        </span>
      </div>

      <div className="mt-2.5 flex items-center gap-1.5">
        {!timer && (
          <Button type="button" size="sm" onClick={onStart} className="w-full">
            <Play size={12} /> Start timer
          </Button>
        )}
        {timer && (
          <>
            {running ? (
              <Button type="button" size="sm" variant="secondary" onClick={onPause}>
                <Pause size={12} /> Pause
              </Button>
            ) : (
              <Button type="button" size="sm" variant="secondary" onClick={onResume}>
                <Play size={12} /> Resume
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={onStop}
              disabled={!canLog || submitting}
              title={canLog ? "Stop and save this session" : "Write what you worked on first"}
              className="flex-1"
            >
              <Square size={11} /> Stop &amp; log
            </Button>
            <button
              type="button"
              onClick={() => (confirmDiscard ? onDiscard() : setConfirmDiscard(true))}
              className={cn(
                "rounded px-2 py-2 font-mono text-[9px] uppercase tracking-[0.1em] transition-colors",
                confirmDiscard ? "text-danger" : "text-faint hover:text-muted"
              )}
            >
              {confirmDiscard ? "Sure?" : "Discard"}
            </button>
          </>
        )}
      </div>
      {timer && !canLog && (
        <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-faint">
          Add what you worked on to log it
        </p>
      )}
    </div>
  );
}
