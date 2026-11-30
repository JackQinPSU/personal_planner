"use client";

import { FormEvent, useState } from "react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { LogEntryDTO } from "@/lib/types";
import { toLocalDate } from "@/lib/dateUtils";
import { timesOnDay, toTimeInput } from "@/lib/sessionTimer";
import { cn } from "@/lib/cn";

// Inline editor for a logged session: fix the times after forgetting to start
// or stop, or correct the task, notes and minutes.
export function EntryEditor({
  entry,
  onSaved,
  onDeleted,
  onCancel,
}: {
  entry: LogEntryDTO;
  onSaved: () => Promise<void> | void;
  onDeleted: () => Promise<void> | void;
  onCancel: () => void;
}) {
  const day = entry.startedAt ? new Date(entry.startedAt) : toLocalDate(entry.date);
  const [task, setTask] = useState(entry.task);
  const [output, setOutput] = useState(entry.output ?? "");
  const [start, setStart] = useState(entry.startedAt ? toTimeInput(new Date(entry.startedAt)) : "");
  const [end, setEnd] = useState(entry.endedAt ? toTimeInput(new Date(entry.endedAt)) : "");
  const [minutes, setMinutes] = useState(entry.durationMinutes);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Changing a time resets the minutes to the span; pauses can't be recovered
  // from two clock times, so the minutes stay editable afterwards.
  function changeTime(nextStart: string, nextEnd: string) {
    setStart(nextStart);
    setEnd(nextEnd);
    if (nextStart && nextEnd) {
      const { startedAt, endedAt } = timesOnDay(day, nextStart, nextEnd);
      setMinutes(Math.max(1, Math.round((endedAt.getTime() - startedAt.getTime()) / 60000)));
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!task.trim()) return setError("Task can't be empty");
    if (!(minutes >= 1)) return setError("Minutes must be at least 1");
    if (Boolean(start) !== Boolean(end)) return setError("Set both start and end, or clear both");

    const times = start && end ? timesOnDay(day, start, end) : null;
    setBusy(true);
    try {
      const res = await fetch(`/api/log-entries/${entry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: task.trim(),
          output: output.trim() || null,
          durationMinutes: Math.round(minutes),
          startedAt: times ? times.startedAt.toISOString() : null,
          endedAt: times ? times.endedAt.toISOString() : null,
        }),
      });
      if (!res.ok) return setError("Couldn't save");
      await onSaved();
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirmDelete) return setConfirmDelete(true);
    setBusy(true);
    try {
      const res = await fetch(`/api/log-entries/${entry.id}`, { method: "DELETE" });
      if (!res.ok) return setError("Couldn't delete");
      await onDeleted();
    } finally {
      setBusy(false);
    }
  }

  const label = "mb-1 block font-mono text-[9px] uppercase tracking-[0.12em] text-dim";

  return (
    <form onSubmit={save} className="space-y-2 rounded border border-flame/40 bg-inset p-2.5">
      <Input value={task} onChange={(e) => setTask(e.target.value)} className="py-1.5" aria-label="Task" />
      <Input
        value={output}
        onChange={(e) => setOutput(e.target.value)}
        placeholder="Notes / output (optional)"
        className="py-1.5"
        aria-label="Notes"
      />
      <div className="grid grid-cols-3 gap-1.5">
        <label>
          <span className={label}>Start</span>
          <Input
            type="time"
            value={start}
            onChange={(e) => changeTime(e.target.value, end)}
            className="px-1.5 py-1.5 text-[12px]"
          />
        </label>
        <label>
          <span className={label}>End</span>
          <Input
            type="time"
            value={end}
            onChange={(e) => changeTime(start, e.target.value)}
            className="px-1.5 py-1.5 text-[12px]"
          />
        </label>
        <label>
          <span className={label}>Minutes</span>
          <Input
            type="number"
            min={1}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
            className="px-1.5 py-1.5 text-center text-[12px]"
          />
        </label>
      </div>
      {error && <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-danger">{error}</p>}
      <div className="flex items-center gap-1.5">
        <Button type="submit" size="sm" disabled={busy} className="flex-1">
          Save
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <button
          type="button"
          onClick={remove}
          disabled={busy}
          className={cn(
            "rounded px-2 py-2 font-mono text-[9px] uppercase tracking-[0.1em] transition-colors",
            confirmDelete ? "text-danger" : "text-faint hover:text-danger"
          )}
        >
          {confirmDelete ? "Delete?" : "Delete"}
        </button>
      </div>
    </form>
  );
}
