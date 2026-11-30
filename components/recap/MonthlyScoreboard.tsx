"use client";

import { Check, X } from "lucide-react";
import { MonthlyScoreboard as Monthly, formatHours, formatSignedHours } from "@/lib/focus";
import { FOCUS_AREA_OPTIONS, focusAreaMeta } from "@/lib/types";
import { FocusAreaRow } from "@/components/recap/FocusAreaRow";
import { ProgressBar, SectionCard, StatusPill } from "@/components/recap/Primitives";

function Figure({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: string;
}) {
  return (
    <div className="rounded-[5px] border border-edge-soft bg-inset px-3.5 py-3">
      <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-dim">{label}</p>
      <p
        className="mt-1.5 font-mono text-[22px] font-semibold leading-none tabular-nums"
        style={{ color: tone ?? "#f4f4f5" }}
      >
        {value}
      </p>
      {sub && (
        <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-faint">{sub}</p>
      )}
    </div>
  );
}

function Hit({ ok }: { ok: boolean }) {
  return ok ? (
    <Check size={13} strokeWidth={3} style={{ color: "#4ade80" }} />
  ) : (
    <X size={13} strokeWidth={3} style={{ color: "#f87171" }} />
  );
}

export function MonthlyScoreboardCard({ monthly }: { monthly: Monthly }) {
  const pacePct =
    monthly.ended || monthly.totalTargetHours <= 0
      ? null
      : (monthly.expectedHours / monthly.totalTargetHours) * 100;

  return (
    <div className="flex flex-col gap-3.5">
      <section className="rounded-md border border-edge-strong bg-card p-[18px]">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-dim">
              Month scoreboard
            </h3>
            <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-ghost">
              weekly target × {monthly.daysInMonth} days ÷ 7
            </span>
          </div>
          <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-faint">
            {monthly.ended
              ? "Month complete"
              : `Day ${monthly.elapsedDays} of ${monthly.daysInMonth}`}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <Figure label="Month target" value={formatHours(monthly.totalTargetHours)} />
          <Figure label="Logged" value={formatHours(monthly.totalActualHours)} />
          <Figure
            label="Difference"
            value={formatSignedHours(monthly.diffHours)}
            tone={monthly.diffHours >= 0 ? "#4ade80" : "#fdba74"}
            sub={monthly.diffHours >= 0 ? "over target" : "under target"}
          />
          <Figure label="Progress" value={`${monthly.pct}%`} />
        </div>

        <div className="mt-3.5">
          <ProgressBar
            pct={monthly.pct}
            color={monthly.volumeStatus === "missed" ? "#f87171" : "#fb923c"}
            pacePct={pacePct}
            height={10}
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-ghost">
              {monthly.ended
                ? `Full month · ${formatHours(monthly.totalTargetHours)} target`
                : `Expected by today: ${formatHours(monthly.expectedHours)}`}
            </span>
            <StatusPill status={monthly.volumeStatus} />
          </div>
        </div>

        <div className="mt-3.5 flex flex-col gap-2">
          {monthly.areas.map((area, i) => (
            <FocusAreaRow key={area.area} progress={area} pacePct={pacePct} index={i} />
          ))}
        </div>
      </section>

      {/* Did the weekly system actually hold? Finished weeks only. */}
      <SectionCard
        title="Weekly system"
        hint="completed Mon–Sun weeks only"
        right={
          <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-faint">
            {monthly.completedWeekCount} completed
          </span>
        }
      >
        {monthly.completedWeekCount === 0 ? (
          <p className="py-6 text-center font-mono text-[11px] uppercase tracking-[0.08em] text-faint">
            No Mon–Sun week in this month has finished yet
          </p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2.5">
              <Figure
                label="Hit 18h total"
                value={`${monthly.weeksMetTotalGoal}/${monthly.completedWeekCount}`}
                sub="weeks"
              />
              <Figure
                label="Hit all three"
                value={`${monthly.weeksMetAllAreas}/${monthly.completedWeekCount}`}
                sub="weeks"
              />
              <Figure
                label="Avg per week"
                value={
                  monthly.avgHoursPerCompletedWeek === null
                    ? "—"
                    : formatHours(monthly.avgHoursPerCompletedWeek)
                }
                sub="completed weeks"
              />
            </div>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse">
                <thead>
                  <tr className="border-b border-edge-soft">
                    <th className="py-1.5 pr-3 text-left font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-dim">
                      Week
                    </th>
                    <th className="py-1.5 px-2 text-right font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-dim">
                      Total
                    </th>
                    {FOCUS_AREA_OPTIONS.map((o) => (
                      <th
                        key={o.value}
                        className="py-1.5 px-2 text-right font-mono text-[9px] font-medium uppercase tracking-[0.12em]"
                        style={{ color: o.color }}
                      >
                        {o.short}
                      </th>
                    ))}
                    <th className="py-1.5 px-2 text-center font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-dim">
                      18h
                    </th>
                    <th className="py-1.5 pl-2 text-center font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-dim">
                      8/3/7
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {monthly.completedWeeks.map((w) => (
                    <tr key={w.startKey} className="border-b border-edge-faint last:border-0">
                      <td className="py-2 pr-3 font-mono text-[11px] text-body">{w.label}</td>
                      <td className="py-2 px-2 text-right font-mono text-[11px] font-semibold tabular-nums text-ink">
                        {formatHours(w.totalHours)}
                      </td>
                      {FOCUS_AREA_OPTIONS.map((o) => (
                        <td
                          key={o.value}
                          className="py-2 px-2 text-right font-mono text-[11px] tabular-nums text-muted"
                        >
                          {formatHours(w.byArea[o.value])}
                        </td>
                      ))}
                      <td className="py-2 px-2 text-center">
                        <span className="inline-flex justify-center">
                          <Hit ok={w.metTotal} />
                        </span>
                      </td>
                      <td className="py-2 pl-2 text-center">
                        <span className="inline-flex justify-center">
                          <Hit ok={w.metAllAreas} />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </SectionCard>

      <SectionCard title="vs previous month" hint={monthly.previous.label}>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <Figure
            label="Total change"
            value={formatSignedHours(monthly.previous.diffHours)}
            tone={monthly.previous.diffHours >= 0 ? "#4ade80" : "#fdba74"}
            sub={
              monthly.previous.pct === null
                ? `${monthly.previous.label} had none`
                : `${monthly.previous.pct > 0 ? "+" : ""}${monthly.previous.pct}% · was ${formatHours(
                    monthly.previous.totalActualHours
                  )}`
            }
          />
          {monthly.previous.areas.map((a) => (
            <Figure
              key={a.area}
              label={focusAreaMeta(a.area).short}
              value={formatSignedHours(a.diffHours)}
              tone={a.diffHours >= 0 ? "#4ade80" : "#fdba74"}
              sub={`was ${formatHours(a.actualHours)}`}
            />
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
