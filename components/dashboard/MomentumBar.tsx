"use client";

import { useMemo } from "react";
import { Flame, Target } from "lucide-react";
import { ApplicationDTO, DayRatingDTO, LogEntryDTO } from "@/lib/types";
import { computeXP, furthestStageReached, levelFromXP } from "@/lib/momentum";

export function MomentumBar({
  logEntries,
  applications,
  dayRatings,
}: {
  logEntries: LogEntryDTO[];
  applications: ApplicationDTO[];
  dayRatings: DayRatingDTO[];
}) {
  const progress = useMemo(() => {
    const xp = computeXP(logEntries, applications, dayRatings);
    return levelFromXP(xp);
  }, [logEntries, applications, dayRatings]);

  const furthest = useMemo(() => furthestStageReached(applications), [applications]);

  const pct = Math.min(100, Math.round((progress.xpIntoLevel / progress.xpForNextLevel) * 100));
  const filled = Math.round((pct / 100) * 30);

  return (
    <div className="animate-enter relative overflow-hidden rounded-md border border-edge-strong bg-card p-[22px] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
      <div className="mb-[18px] flex flex-wrap items-end justify-between gap-6">
        <div className="flex items-center gap-[18px]">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md border border-edge-strong bg-inset">
            <span className="animate-flicker flex">
              <Flame
                size={30}
                strokeWidth={2}
                style={{ color: "#fb923c", filter: "drop-shadow(0 0 12px rgba(251,146,60,.65))" }}
              />
            </span>
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-dim">
              Momentum
            </p>
            <p className="mt-0.5 flex items-baseline gap-2.5">
              <span className="font-mono text-[13px] font-semibold tracking-[0.16em] text-dim">
                LVL
              </span>
              <span
                key={progress.level}
                className="animate-pop font-mono text-[52px] font-semibold leading-none text-flame"
                style={{ textShadow: "0 0 22px rgba(251,146,60,.45)" }}
              >
                {progress.level}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded border border-edge-strong bg-inset px-3 py-2.5 transition-colors hover:border-faint">
            <Target size={13} strokeWidth={2} className="text-info" />
            <span className="font-mono text-[11px] tracking-[0.06em] text-muted">
              FURTHEST ·{" "}
              <span className="text-ink">
                {furthest ? `${furthest.label} · ${furthest.company}`.toUpperCase() : "NONE YET"}
              </span>
            </span>
          </div>
          <div className="text-right">
            <p className="font-mono text-[20px] font-semibold tabular-nums text-ink-2">
              {progress.xpIntoLevel}
              <span className="text-faint">/{progress.xpForNextLevel}</span>
            </p>
            <p className="mt-0.5 font-mono text-[10px] tracking-[0.14em] text-dim">
              XP TO LVL {progress.level + 1}
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-[3px]">
        {Array.from({ length: 30 }, (_, i) => {
          const on = i < filled;
          const crest = on && i > 24;
          return (
            <span
              key={i}
              className="h-[22px] flex-1 rounded-sm transition-[background,box-shadow] duration-300"
              style={{
                background: on ? (crest ? "#fcd34d" : "#fb923c") : "#22242b",
                boxShadow: on ? "0 0 9px rgba(251,146,60,.5)" : "none",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
