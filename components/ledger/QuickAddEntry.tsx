"use client";

import { FormEvent, useMemo, useState } from "react";
import { INTENSITY_OPTIONS, Intensity, LogEntryDTO, PILLAR_OPTIONS, Pillar } from "@/lib/types";
import { Input, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

const DURATION_PRESETS = [15, 30, 60, 90, 150];

function recentTasks(entries: LogEntryDTO[], pillar: Pillar): string[] {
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
  onAdd,
}: {
  allEntries: LogEntryDTO[];
  onAdd: (data: {
    pillar: Pillar;
    intensity: Intensity;
    task: string;
    durationMinutes: number;
    output: string | null;
  }) => Promise<void>;
}) {
  // Nothing here is pre-picked from a recommendation: pillar and intensity are
  // plain defaults the user overrides per session, because what lands in the
  // log is what the day's push/maintain view reports back.
  const [pillar, setPillar] = useState<Pillar>("FUNDAMENTALS");
  const [intensity, setIntensity] = useState<Intensity>("MAINTAIN");
  const [task, setTask] = useState("");
  const [duration, setDuration] = useState(30);
  const [output, setOutput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const suggestions = useMemo(() => recentTasks(allEntries, pillar), [allEntries, pillar]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!task.trim() || duration <= 0) return;
    setSubmitting(true);
    try {
      await onAdd({
        pillar,
        intensity,
        task: task.trim(),
        durationMinutes: duration,
        output: output.trim() || null,
      });
      setTask("");
      setOutput("");
      setDuration(30);
    } finally {
      setSubmitting(false);
    }
  }

  const activeHint = INTENSITY_OPTIONS.find((o) => o.value === intensity)?.hint;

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

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded border border-edge-strong bg-inset p-0.5">
          {INTENSITY_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              title={opt.hint}
              onClick={() => setIntensity(opt.value)}
              className={cn(
                "rounded-sm px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors",
                intensity === opt.value ? "bg-flame text-panel" : "text-muted hover:text-ink"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-dim">{activeHint}</span>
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
