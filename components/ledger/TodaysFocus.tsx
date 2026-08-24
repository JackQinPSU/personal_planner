"use client";

import { Activity } from "lucide-react";
import { DayIntensityBreakdown, PillarDayActual } from "@/lib/ledgerStats";
import { pillarMeta } from "@/lib/types";

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function ActualPill({ actual, dim }: { actual: PillarDayActual; dim?: boolean }) {
  const meta = pillarMeta(actual.pillar);
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em]"
      style={
        dim
          ? { borderColor: "#2a2c33", background: "#0f1013", color: "#8b90a0" }
          : { borderColor: meta.color, background: `${meta.color}26`, color: meta.color }
      }
      title={`${actual.sessions} session${actual.sessions === 1 ? "" : "s"}`}
    >
      {meta.label}
      <span className="tabular-nums opacity-70">{formatDuration(actual.minutes)}</span>
    </span>
  );
}

function ActualRow({
  label,
  hint,
  actuals,
  empty,
  dim,
}: {
  label: string;
  hint: string;
  actuals: PillarDayActual[];
  empty: string;
  dim?: boolean;
}) {
  return (
    <div>
      <p className="mb-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
        {label} <span className="text-dim">— {hint}</span>
      </p>
      {actuals.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {actuals.map((a) => (
            <ActualPill key={a.pillar} actual={a} dim={dim} />
          ))}
        </div>
      ) : (
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-faint">{empty}</span>
      )}
    </div>
  );
}

/**
 * The day's push and maintain, read straight off the logged sessions — never a
 * recommendation. A pillar appears here only after it has actually been worked
 * on, under whichever intensity the session was logged at.
 */
export function TodaysFocus({
  breakdown,
  isToday,
}: {
  breakdown: DayIntensityBreakdown;
  isToday: boolean;
}) {
  return (
    <div className="rounded-md border border-edge-strong bg-card p-[18px]">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-dim">
            {isToday ? "Today's push & maintain" : "Push & maintain"}
          </h3>
          <span
            className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.12em] text-faint"
            title="Read from the sessions logged on this day"
          >
            <Activity size={10} />
            Logged
          </span>
        </div>
        <span className="font-mono text-[10px] tabular-nums tracking-[0.06em] text-dim">
          {formatDuration(breakdown.totalMinutes)} total
        </span>
      </div>
      <div className="space-y-3.5">
        <ActualRow
          label="Push"
          hint="pillars you pushed on"
          actuals={breakdown.push}
          empty={isToday ? "No push logged yet today" : "No push logged"}
        />
        <ActualRow
          label="Maintain"
          hint="pillars you kept alive"
          actuals={breakdown.maintain}
          empty={isToday ? "No maintenance logged yet today" : "No maintenance logged"}
          dim
        />
      </div>
    </div>
  );
}
