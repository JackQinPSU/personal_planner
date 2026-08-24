"use client";

import { pillarMeta } from "@/lib/types";
import { PillarWeekStat } from "@/lib/ledgerStats";
import { cn } from "@/lib/cn";

export function WeeklyPillarProgress({
  stats,
  compact = false,
}: {
  stats: PillarWeekStat[];
  compact?: boolean;
}) {
  const maxHours = Math.max(1, ...stats.map((s) => s.hours));
  const totalHours = stats.reduce((sum, s) => sum + s.hours, 0);

  const bars = (
    <div className="flex flex-col gap-[11px]">
      {stats.map((stat) => {
        const meta = pillarMeta(stat.pillar);
        const widthPct = Math.max(3, Math.round((stat.hours / maxHours) * 100));
        const lit = stat.hours >= 2;
        return (
          <div key={stat.pillar} className="flex items-center gap-3">
            <span
              className={cn(
                "shrink-0 truncate font-mono text-[10px] uppercase tracking-[0.1em] text-muted",
                compact ? "w-24" : "w-28"
              )}
            >
              {meta.label}
            </span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-sm bg-inset shadow-[inset_0_0_0_1px_#23252c]">
              <div
                className="h-full transition-[width] duration-[850ms] ease-[cubic-bezier(.16,1,.3,1)]"
                style={{
                  width: `${stat.hours > 0 ? widthPct : 0}%`,
                  backgroundColor: meta.color,
                  boxShadow: lit ? `0 0 10px ${meta.color}` : "none",
                }}
              />
            </div>
            <span className="w-[52px] shrink-0 text-right font-mono text-[10px] font-medium tabular-nums text-body">
              {stat.hours.toFixed(1)}h
            </span>
            {!compact && (
              <span className="w-[42px] shrink-0 text-right font-mono text-[9px] uppercase tracking-[0.1em] text-dim">
                {stat.sessions > 0 ? `${stat.sessions}×` : ""}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );

  if (compact) return bars;

  return (
    <div className="rounded-md border border-edge-strong bg-card p-[18px]">
      <div className="mb-3.5 flex items-baseline justify-between">
        <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-dim">
          Weekly pillar progress
        </h3>
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
          {Math.round(totalHours * 10) / 10}h this week
        </span>
      </div>
      {bars}
    </div>
  );
}
