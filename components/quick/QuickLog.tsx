"use client";

import { FormEvent, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLogEntries } from "@/lib/hooks";
import { addDays, dateKey, isSameDay } from "@/lib/dateUtils";
import { FOCUS_AREA_OPTIONS, PILLAR_OPTIONS, pillarMeta } from "@/lib/types";
import { finishTimer, pauseTimer, resumeTimer, startTimer, toTimeInput } from "@/lib/sessionTimer";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { formatDuration, recentTasks } from "@/components/ledger/QuickAddEntry";
import { cn } from "@/lib/cn";
import { useQuickDraft } from "./useQuickDraft";
import { TimerControls } from "./TimerControls";
import { EntryEditor } from "./EntryEditor";
import { WeekExport } from "./WeekExport";

const DURATION_PRESETS = [15, 30, 60, 90];

export function QuickLog({ date, onDateChange }: { date: Date; onDateChange: (d: Date) => void }) {
  const dayKey = dateKey(date);
  const isToday = isSameDay(date, new Date());
  const dayLabel = isToday
    ? "Today"
    : date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const { logEntries, mutate } = useLogEntries();
  // Pillar, task, notes, focus area and the timer persist across reloads and
  // pinning. Focus area follows the ledger form's rule: never inferred from the
  // pillar, off by default.
  const { draft, update } = useQuickDraft();
  const { pillar, task, output, focusArea, mode, timer } = draft;
  const [duration, setDuration] = useState(30);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [needTask, setNeedTask] = useState(false);
  const taskRef = useRef<HTMLInputElement>(null);

  const suggestions = useMemo(() => recentTasks(logEntries, pillar), [logEntries, pillar]);
  const dayEntries = useMemo(
    () =>
      logEntries
        .filter((e) => e.date.slice(0, 10) === dayKey)
        .sort((a, b) => (b.startedAt ?? b.createdAt).localeCompare(a.startedAt ?? a.createdAt)),
    [logEntries, dayKey]
  );
  const dayMinutes = dayEntries.reduce((sum, e) => sum + e.durationMinutes, 0);

  async function createEntry(data: {
    date: string;
    durationMinutes: number;
    startedAt: Date | null;
    endedAt: Date | null;
  }) {
    const res = await fetch("/api/log-entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: data.date,
        pillar,
        task: task.trim(),
        durationMinutes: data.durationMinutes,
        output: output.trim() || null,
        focusArea,
        startedAt: data.startedAt?.toISOString() ?? null,
        endedAt: data.endedAt?.toISOString() ?? null,
      }),
    });
    if (!res.ok) return false;
    const created = await res.json();
    mutate([created, ...logEntries], { revalidate: false });
    return true;
  }

  // Manual entry. Logged for today, it's taken as just finished, so it gets
  // times ending now. For another day the times are unknown and left blank.
  async function handleManualSubmit(e: FormEvent) {
    e.preventDefault();
    if (mode !== "manual" || timer || !task.trim() || duration <= 0) return;
    setSubmitting(true);
    try {
      const now = new Date();
      const ok = await createEntry({
        date: dayKey,
        durationMinutes: duration,
        startedAt: isToday ? new Date(now.getTime() - duration * 60000) : null,
        endedAt: isToday ? now : null,
      });
      if (!ok) return;
      update({ task: "", output: "", focusArea: null });
      setDuration(30);
    } finally {
      setSubmitting(false);
    }
  }

  // Timer entry: logged on the day it started, with the real start and end.
  async function handleStop() {
    if (!timer) return;
    // Stop stays clickable without a task; it points at the box instead of failing silently
    if (!task.trim()) {
      setNeedTask(true);
      taskRef.current?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const done = finishTimer(timer, Date.now());
      const ok = await createEntry({ date: dateKey(done.startedAt), ...done });
      if (!ok) return;
      update({ timer: null, task: "", output: "", focusArea: null });
      if (!isSameDay(done.startedAt, date)) onDateChange(done.startedAt);
    } finally {
      setSubmitting(false);
    }
  }

  const showTimer = mode === "timer" || timer !== null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span
          className={cn(
            "font-mono text-[11px] font-semibold uppercase tracking-[0.14em]",
            isToday ? "text-ink" : "text-flame-light"
          )}
        >
          {dayLabel}
        </span>
        <div className="flex items-center overflow-hidden rounded border border-edge-strong bg-panel">
          <button
            type="button"
            onClick={() => onDateChange(addDays(date, -1))}
            aria-label="Previous day"
            className="p-1.5 text-muted transition-colors hover:bg-hover hover:text-ink"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            onClick={() => onDateChange(new Date())}
            disabled={isToday}
            className="border-x border-edge-strong px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted transition-colors hover:bg-hover hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => onDateChange(addDays(date, 1))}
            aria-label="Next day"
            className="p-1.5 text-muted transition-colors hover:bg-hover hover:text-ink"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      <form onSubmit={handleManualSubmit} className="rounded-md border border-edge-strong bg-card p-3">
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {PILLAR_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => update({ pillar: opt.value })}
              className="rounded-full border px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.08em] transition-[border-color,background,color] duration-150"
              style={
                pillar === opt.value
                  ? { borderColor: opt.color, background: `${opt.color}26`, color: opt.color }
                  : { borderColor: "#2a2c33", background: "#0f1013", color: "#6b7080" }
              }
            >
              {opt.label}
            </button>
          ))}
        </div>

        <Input
          ref={taskRef}
          value={task}
          onChange={(e) => {
            update({ task: e.target.value });
            setNeedTask(false);
          }}
          className={cn(needTask && "border-flame shadow-[0_0_0_3px_rgba(251,146,60,0.35)]")}
          placeholder="What did you work on?"
          list="quick-task-suggestions"
          autoFocus
        />
        <datalist id="quick-task-suggestions">
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <Input
          value={output}
          onChange={(e) => update({ output: e.target.value })}
          placeholder="Notes / output (optional)"
          className="mt-1.5 py-2 text-[12px]"
        />

        {/* Timer vs. typed minutes. Locked to the timer while one is running. */}
        <div className="mt-2.5 flex gap-1">
          {(["timer", "manual"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => update({ mode: m })}
              disabled={timer !== null && m === "manual"}
              className={cn(
                "flex-1 rounded px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] transition-colors disabled:opacity-30",
                (m === "timer") === showTimer ? "bg-hover text-ink" : "text-faint hover:text-muted"
              )}
            >
              {m === "timer" ? "Timer" : "Enter minutes"}
            </button>
          ))}
        </div>

        {showTimer ? (
          <TimerControls
            timer={timer}
            canLog={task.trim().length > 0}
            submitting={submitting}
            onStart={() => update({ timer: startTimer(Date.now()) })}
            onPause={() => timer && update({ timer: pauseTimer(timer, Date.now()) })}
            onResume={() => timer && update({ timer: resumeTimer(timer, Date.now()) })}
            onStop={handleStop}
            onDiscard={() => update({ timer: null })}
            onRestart={() => update({ timer: startTimer(Date.now()) })}
          />
        ) : (
          <div className="mt-2.5 flex items-center gap-1.5">
            {DURATION_PRESETS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDuration(d)}
                className="rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium tabular-nums transition-[border-color,background,color] duration-150"
                style={
                  duration === d
                    ? { borderColor: "#fb923c", background: "rgba(251,146,60,.14)", color: "#fdba74" }
                    : { borderColor: "#2a2c33", background: "#0f1013", color: "#6b7080" }
                }
              >
                {d}m
              </button>
            ))}
            <Input
              type="number"
              min={1}
              value={duration}
              onChange={(e) => setDuration(Math.max(1, Number(e.target.value) || 0))}
              className="ml-auto w-14 px-2 py-1.5 text-center"
              aria-label="Minutes"
            />
          </div>
        )}

        <div className="mt-2.5">
          <p className="mb-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-dim">
            Focus area
          </p>
          <div className="flex flex-wrap gap-1.5">
            {[{ value: null, short: "None", color: "#6b7080" }, ...FOCUS_AREA_OPTIONS].map((opt) => (
              <button
                key={opt.value ?? "none"}
                type="button"
                onClick={() => update({ focusArea: opt.value })}
                className="rounded-full border px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.08em] transition-[border-color,background,color] duration-150"
                style={
                  focusArea === opt.value
                    ? { borderColor: opt.color, background: `${opt.color}26`, color: opt.value ? opt.color : "#c7cad2" }
                    : { borderColor: "#2a2c33", background: "#0f1013", color: "#6b7080" }
                }
              >
                {opt.short}
              </button>
            ))}
          </div>
        </div>

        {!showTimer && (
          <Button type="submit" size="sm" disabled={submitting || !task.trim()} className="mt-3 w-full">
            + Log it
          </Button>
        )}
      </form>

      <div className="rounded-md border border-edge-strong bg-card p-3">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-dim">
            {isToday ? "Logged today" : "Logged"}
          </h3>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-faint tabular-nums">
            {formatDuration(dayMinutes)}
          </span>
        </div>
        {dayEntries.length === 0 ? (
          <p className="py-3 text-center font-mono text-[10px] uppercase tracking-[0.1em] text-faint">
            Nothing logged yet
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {dayEntries.map((e) => (
              <li key={e.id}>
                {editingId === e.id ? (
                  <EntryEditor
                    entry={e}
                    onCancel={() => setEditingId(null)}
                    onSaved={async () => {
                      setEditingId(null);
                      await mutate();
                    }}
                    onDeleted={async () => {
                      setEditingId(null);
                      await mutate();
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingId(e.id)}
                    title={e.output ? `${e.output}\n\nClick to edit` : "Click to edit times, task or notes"}
                    className="flex w-full items-center gap-2 rounded border border-edge-mid bg-inset px-2.5 py-1.5 text-left transition-colors hover:border-faint"
                  >
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ background: pillarMeta(e.pillar).color }}
                    />
                    {e.startedAt && e.endedAt && (
                      <span className="shrink-0 font-mono text-[10px] text-faint tabular-nums">
                        {toTimeInput(new Date(e.startedAt))}–{toTimeInput(new Date(e.endedAt))}
                      </span>
                    )}
                    <span className="min-w-0 flex-1 truncate text-[12px] text-ink-2">{e.task}</span>
                    <span className="shrink-0 font-mono text-[10px] text-dim tabular-nums">
                      {formatDuration(e.durationMinutes)}
                    </span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <WeekExport entries={logEntries} date={date} />
    </div>
  );
}
