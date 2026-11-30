"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Square } from "lucide-react";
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
  onRestart,
}: {
  timer: TimerState | null;
  canLog: boolean;
  submitting: boolean;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onDiscard: () => void;
  onRestart: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  // Restart and Discard both throw away the elapsed time, so each takes a second click
  const [confirming, setConfirming] = useState<"restart" | "discard" | null>(null);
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
    if (!confirming) return;
    const id = setTimeout(() => setConfirming(null), 3000);
    return () => clearTimeout(id);
  }, [confirming]);

  function confirmThen(action: "restart" | "discard", run: () => void) {
    if (confirming === action) {
      setConfirming(null);
      run();
    } else {
      setConfirming(action);
    }
  }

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
              disabled={submitting}
              title={canLog ? "Stop and save this session" : "Write what you worked on first"}
              className="flex-1"
            >
              <Square size={11} /> Stop &amp; log
            </Button>
            <button
              type="button"
              onClick={() => confirmThen("restart", onRestart)}
              title="Restart from 0:00 (keeps the task and notes)"
              aria-label="Restart timer"
              className={cn(
                "inline-flex items-center gap-1 rounded px-1.5 py-2 font-mono text-[9px] uppercase tracking-[0.1em] transition-colors",
                confirming === "restart" ? "text-flame-light" : "text-faint hover:text-muted"
              )}
            >
              <RotateCcw size={12} />
              {confirming === "restart" && "Sure?"}
            </button>
            <button
              type="button"
              onClick={() => confirmThen("discard", onDiscard)}
              className={cn(
                "rounded px-1.5 py-2 font-mono text-[9px] uppercase tracking-[0.1em] transition-colors",
                confirming === "discard" ? "text-danger" : "text-faint hover:text-muted"
              )}
            >
              {confirming === "discard" ? "Sure?" : "Discard"}
            </button>
          </>
        )}
      </div>
      {timer && !canLog && (
        <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-flame-light">
          ↑ Type what you worked on above to log it
        </p>
      )}
    </div>
  );
}
