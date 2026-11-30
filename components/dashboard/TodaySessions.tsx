"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { LogEntryDTO, pillarMeta } from "@/lib/types";
import { dateKey } from "@/lib/dateUtils";
import { derivedEntryMeta } from "@/lib/ledgerStats";

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function TodaySessions({ entries }: { entries: LogEntryDTO[] }) {
  const todayKey = dateKey(new Date());
  const rows = entries
    .filter((e) => e.date.slice(0, 10) === todayKey)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div
      className="animate-enter rounded-md border border-edge-strong bg-card p-5"
      style={{ animationDelay: "0.16s" }}
    >
      <div className="mb-3.5 flex items-center justify-between">
        <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-dim">
          Today
        </h3>
        <Link
          href="/ledger"
          className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-dim transition-colors hover:text-ink"
        >
          Open ledger
          <ArrowUpRight size={12} />
        </Link>
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center font-mono text-[11px] uppercase tracking-[0.1em] text-faint">
          Nothing logged today
        </p>
      ) : (
        <div className="flex flex-col gap-[7px]">
          {rows.map((e, i) => {
            const meta = pillarMeta(e.pillar);
            const derived = derivedEntryMeta(e);
            return (
              <div
                key={e.id}
                className="animate-enter relative flex items-center gap-3 overflow-hidden rounded border border-edge-mid bg-inset px-3 py-2.5 transition-[border-color,transform,background] duration-200 hover:translate-x-[3px] hover:border-faint hover:bg-hover"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <span
                  className="absolute left-0 top-0 bottom-0 w-0.5"
                  style={{ background: meta.color, boxShadow: `0 0 8px ${meta.color}` }}
                />
                <span
                  className="w-[92px] shrink-0 truncate font-mono text-[10px] uppercase tracking-[0.08em]"
                  style={{ color: meta.color }}
                >
                  {meta.label}
                </span>
                <span className="truncate text-[13px] text-ink-2">{e.task}</span>
                <span className="ml-auto shrink-0 font-mono text-[10px] uppercase tracking-[0.08em] text-dim">
                  {derived ? `${derived.badge} · ${formatDuration(e.durationMinutes)}` : formatDuration(e.durationMinutes)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
