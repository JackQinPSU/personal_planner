"use client";

import { ArrowUpRight, Trash2 } from "lucide-react";
import Link from "next/link";
import {
  FOCUS_AREA_OPTIONS,
  FocusArea,
  intensityForMinutes,
  isFocusArea,
  LogEntryDTO,
  pillarMeta,
} from "@/lib/types";
import { derivedEntryMeta, pillarDayKey, pillarDayTotals } from "@/lib/ledgerStats";

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/**
 * Focus area on an existing session: shown when set, editable either way.
 * Unset reads as a muted dash rather than a warning — plenty of good work
 * belongs to no focus area at all.
 */
function FocusAreaSelect({
  value,
  onChange,
}: {
  value: FocusArea | null;
  onChange: (next: FocusArea | null) => void;
}) {
  const meta = value ? FOCUS_AREA_OPTIONS.find((o) => o.value === value) : null;
  return (
    <select
      value={value ?? ""}
      aria-label="Focus area"
      title={meta ? `Focus area: ${meta.label}` : "No focus area — counts toward no recap goal"}
      onChange={(e) => onChange(isFocusArea(e.target.value) ? e.target.value : null)}
      className="shrink-0 cursor-pointer appearance-none rounded-sm border bg-inset px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.08em] outline-none transition-colors [&>option]:bg-panel [&>option]:text-ink"
      style={
        meta
          ? { color: meta.color, background: meta.bg, borderColor: meta.border }
          : { color: "#4b5060", borderColor: "#23252c" }
      }
    >
      <option value="">— focus</option>
      {FOCUS_AREA_OPTIONS.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.short}
        </option>
      ))}
    </select>
  );
}

export function EntryList({
  entries,
  onDelete,
  onSetFocusArea,
}: {
  entries: LogEntryDTO[];
  onDelete: (id: string) => void;
  onSetFocusArea: (id: string, focusArea: FocusArea | null) => void;
}) {
  if (entries.length === 0) {
    return (
      <p className="py-8 text-center font-mono text-[11px] uppercase tracking-[0.08em] text-faint">
        Nothing logged yet — even &quot;day ok&quot; counts
      </p>
    );
  }

  // Push/maintain belongs to the pillar's whole day, so every row for the same
  // pillar carries the same badge — read off these totals, not off the row.
  const dayTotals = pillarDayTotals(entries);

  return (
    <div className="flex flex-col gap-1.5">
      {entries.map((entry, i) => {
        const meta = pillarMeta(entry.pillar);
        const pillarMinutes =
          dayTotals.get(pillarDayKey(entry.date.slice(0, 10), entry.pillar))?.minutes ??
          entry.durationMinutes;
        const isPush = intensityForMinutes(pillarMinutes) === "PUSH";
        const derived = derivedEntryMeta(entry);
        return (
          <div
            key={entry.id}
            className="animate-row flex items-center gap-2.5 rounded border border-edge-mid bg-inset px-3 py-2.5 transition-[border-color,transform] duration-150 hover:translate-x-[3px] hover:border-faint"
            style={{ animationDelay: `${Math.min(i, 14) * 22}ms` }}
          >
            <span
              className="inline-flex shrink-0 items-center rounded-sm px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em]"
              style={{ color: meta.color, background: meta.bg }}
            >
              {meta.label}
            </span>
            <span
              className="inline-flex shrink-0 items-center rounded-sm px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.1em]"
              title={
                derived
                  ? undefined
                  : `${formatDuration(pillarMinutes)} on ${meta.label} this day`
              }
              style={
                derived
                  ? { border: "1px solid rgba(34,211,238,.45)", color: "#22d3ee" }
                  : isPush
                    ? { background: "#fb923c", color: "#131417" }
                    : { border: "1px solid #2a2c33", color: "#8b90a0" }
              }
            >
              {derived ? derived.badge : isPush ? "Push" : "Maintain"}
            </span>
            <span
              className="shrink-0 font-mono text-[11px] font-semibold text-flame-light"
              style={derived ? { opacity: 0.6 } : undefined}
              title={derived ? "Nominal minutes, counted automatically" : undefined}
            >
              {formatDuration(entry.durationMinutes)}
            </span>
            {!derived && (
              <FocusAreaSelect
                value={entry.focusArea}
                onChange={(next) => onSetFocusArea(entry.id, next)}
              />
            )}
            <span className="shrink-0 truncate text-[13px] font-medium text-ink">{entry.task}</span>
            {entry.output && (
              <span className="truncate text-[12px] text-dim">{entry.output}</span>
            )}
            {derived ? (
              <Link
                href={derived.href}
                className="ml-auto shrink-0 text-ghost transition-colors hover:text-info"
                title="View in Applications"
              >
                <ArrowUpRight size={14} />
              </Link>
            ) : (
              <button
                onClick={() => onDelete(entry.id)}
                className="ml-auto shrink-0 text-ghost transition-colors hover:text-danger"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
