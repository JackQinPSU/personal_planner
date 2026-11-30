"use client";

import { FormEvent, useMemo, useState } from "react";
import {
  FOCUS_AREA_OPTIONS,
  FocusArea,
  intensityForMinutes,
  intensityMeta,
  LogEntryDTO,
  PILLAR_OPTIONS,
  Pillar,
  pillarMeta,
  PUSH_THRESHOLD_MINUTES,
} from "@/lib/types";
import { Input, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

const DURATION_PRESETS = [15, 30, 60, 90, 150];

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function recentTasks(entries: LogEntryDTO[], pillar: Pillar): string[] {
  const counts = new Map<string, { count: number; last: string }>();
  for (const e of entries) {
    if (e.pillar !== pillar) continue;
    const cur = counts.get(e.task) ?? { count: 0, last: e.date };
    cur.count += 1;
    if (e.date > cur.last) cur.last = e.date;
    counts.set(e.task, cur);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1].count - a[1].count || (b[1].last > a[1].last ? 1 : -1))
    .slice(0, 5)
    .map(([task]) => task);
}

export function QuickAddEntry({
  allEntries,
  dayEntries,
  onAdd,
}: {
  allEntries: LogEntryDTO[];
  // Everything already logged on the day being edited, so the form can show
  // where this session lands the pillar. Includes application-derived entries.
  dayEntries: LogEntryDTO[];
  onAdd: (data: {
    pillar: Pillar;
    task: string;
    durationMinutes: number;
    output: string | null;
    focusArea: FocusArea | null;
  }) => Promise<void>;
}) {
  // Nothing here is pre-picked from a recommendation, and there is no intensity
  // to pick: push vs. maintain falls out of the day's total on the pillar.
  const [pillar, setPillar] = useState<Pillar>("FUNDAMENTALS");
  const [task, setTask] = useState("");
  const [duration, setDuration] = useState(30);
  const [output, setOutput] = useState("");
  // Focus area stays off unless it is chosen. Picking a pillar never picks one:
  // plenty of Fundamentals work is not AI Infra learning, and a goal that
  // auto-fills is a goal that lies.
  const [focusArea, setFocusArea] = useState<FocusArea | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const suggestions = useMemo(() => recentTasks(allEntries, pillar), [allEntries, pillar]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!task.trim() || duration <= 0) return;
    setSubmitting(true);
    try {
      await onAdd({
        pillar,
        task: task.trim(),
        durationMinutes: duration,
        output: output.trim() || null,
        focusArea,
      });
      setTask("");
      setOutput("");
      setDuration(30);
      setFocusArea(null);
    } finally {
      setSubmitting(false);
    }
  }

  // Where this session leaves the pillar for the day. Same rule the ledger
  // reads back, so the form never promises an intensity the log won't show.
  const loggedOnPillar = useMemo(
    () =>
      dayEntries
        .filter((e) => e.pillar === pillar)
        .reduce((sum, e) => sum + e.durationMinutes, 0),
    [dayEntries, pillar]
  );
  const projectedMinutes = loggedOnPillar + duration;
  const projectedIntensity = intensityForMinutes(projectedMinutes);
  const minutesToPush = PUSH_THRESHOLD_MINUTES - projectedMinutes;

  return (
    <form onSubmit={handleSubmit} className="rounded-md border border-edge-strong bg-card p-[18px]">
      <h3 className="mb-3.5 font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-dim">
        Log a session
      </h3>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {PILLAR_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setPillar(opt.value)}
            className="rounded-full border px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] transition-[border-color,background,color,transform] duration-150 hover:-translate-y-px"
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

      {/* Read-only: intensity is decided by the day's total on this pillar, so
          this shows where the session lands it rather than asking. */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span
          className="inline-flex items-center rounded-sm px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em]"
          style={
            projectedIntensity === "PUSH"
              ? { background: "#fb923c", color: "#131417" }
              : { border: "1px solid #2a2c33", color: "#8b90a0" }
          }
        >
          {intensityMeta(projectedIntensity).label}
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-dim">
          {formatDuration(projectedMinutes)} on {pillarMeta(pillar).label} this day
          {projectedIntensity === "MAINTAIN" &&
            ` — ${formatDuration(minutesToPush)} more makes it a push`}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={task}
          onChange={(e) => setTask(e.target.value)}
          placeholder="Task (e.g. Custom allocator)"
          list="ledger-task-suggestions"
          className="min-w-[180px] flex-1"
        />
        <datalist id="ledger-task-suggestions">
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>

        <div className="flex items-center gap-1.5">
          <Input
            type="number"
            min={1}
            value={duration}
            onChange={(e) => setDuration(Math.max(1, Number(e.target.value) || 0))}
            className="w-16 text-center"
          />
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-dim">min</span>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {DURATION_PRESETS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDuration(d)}
            className="rounded-full border px-3 py-1 font-mono text-[10px] font-medium tabular-nums transition-[border-color,background,color] duration-150"
            style={
              duration === d
                ? { borderColor: "#fb923c", background: "rgba(251,146,60,.14)", color: "#fdba74" }
                : { borderColor: "#2a2c33", background: "#0f1013", color: "#6b7080" }
            }
          >
            {d}m
          </button>
        ))}
      </div>

      {/* Focus area — optional, independent of the pillar, and never inferred
          from it. "None" is the default and a perfectly good answer. */}
      <div className="mt-3">
        <p className="mb-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-dim">
          Focus area <span className="text-ghost">— counts toward the recap goals</span>
        </p>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setFocusArea(null)}
            className="rounded-full border px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] transition-[border-color,background,color] duration-150"
            style={
              focusArea === null
                ? { borderColor: "#6b7080", background: "#1c1e24", color: "#c7cad2" }
                : { borderColor: "#2a2c33", background: "#0f1013", color: "#6b7080" }
            }
          >
            None
          </button>
          {FOCUS_AREA_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFocusArea(opt.value)}
              title={`${opt.label} — usually logged under ${pillarMeta(opt.pillarHome).label}`}
              className="rounded-full border px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] transition-[border-color,background,color] duration-150"
              style={
                focusArea === opt.value
                  ? { borderColor: opt.color, background: `${opt.color}26`, color: opt.color }
                  : { borderColor: "#2a2c33", background: "#0f1013", color: "#6b7080" }
              }
            >
              {opt.short}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3">
        <Textarea
          value={output}
          onChange={(e) => setOutput(e.target.value)}
          placeholder="Output / accomplishment (e.g. Implemented custom allocator)"
          rows={2}
        />
      </div>

      <Button type="submit" size="sm" disabled={submitting} className="mt-3">
        + Log it
      </Button>
    </form>
  );
}
