"use client";

import { AlertTriangle } from "lucide-react";
import { WeeklyScoreboard as Weekly, formatHours } from "@/lib/focus";
import { focusAreaMeta } from "@/lib/types";
import { FocusAreaRow } from "@/components/recap/FocusAreaRow";
import { GapNumber, ProgressBar, StatusPill } from "@/components/recap/Primitives";

function Figure({
  label,
  children,
  sub,
}: {
  label: string;
  children: React.ReactNode;
  sub?: React.ReactNode;
}) {
  return (
    <div className="rounded-[5px] border border-edge-soft bg-inset px-3.5 py-3">
      <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-dim">{label}</p>
      <div className="mt-1.5 font-mono text-[22px] font-semibold leading-none tabular-nums text-ink">
        {children}
      </div>
      {sub && <div className="mt-1.5">{sub}</div>}
    </div>
  );
}

export function WeeklyScoreboardCard({ weekly }: { weekly: Weekly }) {
  const pacePct =
    weekly.ended || weekly.totalTargetHours <= 0
      ? null
      : (weekly.expectedHours / weekly.totalTargetHours) * 100;

  const balanceLabel = weekly.balanced
    ? "Balanced"
    : `${weekly.shortfalls.length} of 3 areas below target`;

  return (
    <section className="rounded-md border border-edge-strong bg-card p-[18px]">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-dim">
          Week scoreboard
        </h3>
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-faint">
          {weekly.ended
            ? "Week complete"
            : `Day ${weekly.elapsedDays} of ${weekly.range.days.length}`}
        </span>
      </div>

      {/* Question 1: did I hit 18 hours? */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Figure label="Total logged">{formatHours(weekly.totalActualHours)}</Figure>
        <Figure label="Total target">{formatHours(weekly.totalTargetHours)}</Figure>
        <Figure
          label={weekly.remainingHours > 0 ? "Remaining" : "Over target"}
          sub={
            <GapNumber
              remainingHours={weekly.remainingHours}
              overHours={weekly.overHours}
            />
          }
        >
          {weekly.remainingHours > 0
            ? formatHours(weekly.remainingHours)
            : formatHours(weekly.overHours)}
        </Figure>
        <Figure label="Progress">{weekly.pct}%</Figure>
      </div>

      <div className="mt-3.5">
        <ProgressBar
          pct={weekly.pct}
          color={weekly.volumeStatus === "missed" ? "#f87171" : "#fb923c"}
          pacePct={pacePct}
          height={10}
        />
        {!weekly.ended && weekly.totalTargetHours > 0 && (
          <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-ghost">
            Pace line: {formatHours(weekly.expectedHours)} expected by end of today
          </p>
        )}
      </div>

      {/* Volume and balance are separate measurements — shown side by side so
          they can disagree without one hiding the other. */}
      <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="flex items-center justify-between gap-2 rounded-[5px] border border-edge-soft bg-inset px-3.5 py-2.5">
          <div>
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-dim">Volume</p>
            <p className="mt-0.5 font-mono text-[11px] text-muted">
              {formatHours(weekly.totalActualHours)} of {formatHours(weekly.totalTargetHours)}
            </p>
          </div>
          <StatusPill status={weekly.volumeStatus} />
        </div>

        <div className="flex items-center justify-between gap-2 rounded-[5px] border border-edge-soft bg-inset px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-dim">Balance</p>
            <p className="mt-0.5 truncate font-mono text-[11px] text-muted">
              {weekly.balanced
                ? "All three area goals met"
                : weekly.shortfalls
                    .map(
                      (s) =>
                        `${focusAreaMeta(s.area).short} ${formatHours(s.missingHours)} short`
                    )
                    .join(" · ")}
            </p>
          </div>
          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-sm border px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em]"
            style={
              weekly.balanced
                ? { color: "#4ade80", background: "rgba(74,222,128,.12)", borderColor: "rgba(74,222,128,.5)" }
                : { color: "#fbbf24", background: "rgba(251,191,36,.1)", borderColor: "rgba(251,191,36,.45)" }
            }
          >
            {balanceLabel}
          </span>
        </div>
      </div>

      {/* The explicit callout the brief asks for: total met, an area missed. */}
      {weekly.volumeMetButUnbalanced && (
        <div
          className="mt-3 flex items-start gap-2.5 rounded-[5px] border px-3.5 py-2.5"
          style={{ borderColor: "rgba(251,191,36,.45)", background: "rgba(251,191,36,.07)" }}
        >
          <AlertTriangle size={14} className="mt-0.5 shrink-0" style={{ color: "#fbbf24" }} />
          <p className="text-[12px] leading-[1.55] text-body">
            <span className="font-semibold" style={{ color: "#fbbf24" }}>
              Volume met, balance missed.
            </span>{" "}
            {formatHours(weekly.totalActualHours)} logged against an{" "}
            {formatHours(weekly.totalTargetHours)} target, but{" "}
            {weekly.shortfalls
              .map((s) => `${focusAreaMeta(s.area).label} is ${formatHours(s.missingHours)} short`)
              .join(" and ")}
            .
          </p>
        </div>
      )}

      <div className="mt-3.5 flex flex-col gap-2">
        {weekly.areas.map((area, i) => (
          <FocusAreaRow key={area.area} progress={area} pacePct={pacePct} index={i} />
        ))}
      </div>
    </section>
  );
}
