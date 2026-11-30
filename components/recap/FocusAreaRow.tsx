"use client";

import { AreaProgress, formatHours } from "@/lib/focus";
import { focusAreaMeta } from "@/lib/types";
import { GapNumber, ProgressBar, StatusPill } from "@/components/recap/Primitives";

/**
 * One focus area, one compact row: name, target, actual, gap, percent, status.
 * Every one of those is a number or a word — the colour only repeats what the
 * row already says.
 */
export function FocusAreaRow({
  progress,
  pacePct,
  index = 0,
}: {
  progress: AreaProgress;
  /** Expected-by-today marker, omitted once the period is over. */
  pacePct?: number | null;
  index?: number;
}) {
  const meta = focusAreaMeta(progress.area);

  return (
    <div
      className="animate-row rounded-[5px] border border-edge-soft bg-inset px-3.5 py-3"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="h-2 w-2 shrink-0 rounded-sm"
            style={{ background: meta.color, boxShadow: `0 0 8px ${meta.color}` }}
          />
          <span className="truncate text-[13px] font-semibold text-ink">{meta.label}</span>
          <span className="hidden font-mono text-[9px] uppercase tracking-[0.08em] text-ghost sm:inline">
            usually {meta.pillarHome.replace("_", " ").toLowerCase()}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <span className="font-mono text-[13px] font-semibold tabular-nums text-ink">
            {formatHours(progress.actualHours)}
            <span className="text-dim"> / {formatHours(progress.targetHours)}</span>
          </span>
          <span className="w-11 text-right font-mono text-[11px] tabular-nums text-muted">
            {progress.pct}%
          </span>
          <StatusPill status={progress.status} size="xs" />
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <ProgressBar pct={progress.pct} color={meta.color} pacePct={pacePct} />
        </div>
        <GapNumber
          remainingHours={progress.remainingHours}
          overHours={progress.overHours}
          className="w-[92px] shrink-0 text-right"
        />
      </div>
    </div>
  );
}
