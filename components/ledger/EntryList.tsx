"use client";

import { ArrowUpRight, Trash2 } from "lucide-react";
import Link from "next/link";
import { LogEntryDTO, pillarMeta } from "@/lib/types";
import { isApplicationEntry } from "@/lib/ledgerStats";

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function EntryList({
  entries,
  onDelete,
}: {
  entries: LogEntryDTO[];
  onDelete: (id: string) => void;
}) {
  if (entries.length === 0) {
    return (
      <p className="py-8 text-center font-mono text-[11px] uppercase tracking-[0.08em] text-faint">
        Nothing logged yet — even &quot;day ok&quot; counts
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      {entries.map((entry, i) => {
        const meta = pillarMeta(entry.pillar);
        const isPush = entry.intensity === "PUSH";
        const fromApplication = isApplicationEntry(entry);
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
              style={
                fromApplication
                  ? { border: "1px solid rgba(34,211,238,.45)", color: "#22d3ee" }
                  : isPush
                    ? { background: "#fb923c", color: "#131417" }
                    : { border: "1px solid #2a2c33", color: "#8b90a0" }
              }
            >
              {fromApplication ? "Applied" : isPush ? "Push" : "Maintain"}
            </span>
            {!fromApplication && (
              <span className="shrink-0 font-mono text-[11px] font-semibold text-flame-light">
                {formatDuration(entry.durationMinutes)}
              </span>
            )}
            <span className="shrink-0 truncate text-[13px] font-medium text-ink">{entry.task}</span>
            {entry.output && (
              <span className="truncate text-[12px] text-dim">{entry.output}</span>
            )}
            {fromApplication ? (
              <Link
                href="/applications"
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
