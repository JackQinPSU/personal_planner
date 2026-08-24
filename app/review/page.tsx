"use client";

import { useMemo } from "react";
import { Flame } from "lucide-react";
import { useApplications, useLogEntries } from "@/lib/hooks";
import { PILLAR_OPTIONS } from "@/lib/types";
import { applicationsToLogEntries } from "@/lib/ledgerStats";
import { buildPillarGrid, cellStyle, GridCell, PillarGrid } from "@/lib/contributionGrid";

const CELL = 11; // px, square side
const GAP = 3; // px, between cells and columns
const WEEKDAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];

function formatCellTitle(cell: GridCell): string {
  const dateLabel = cell.date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  if (cell.sessions === 0) return `No activity · ${dateLabel}`;
  const h = Math.floor(cell.minutes / 60);
  const m = cell.minutes % 60;
  const dur = h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
  return `${cell.sessions} session${cell.sessions > 1 ? "s" : ""} · ${dur} · ${dateLabel}`;
}

function ContributionGrid({ grid, color }: { grid: PillarGrid; color: string }) {
  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex gap-[3px]" style={{ width: "max-content" }}>
        {/* left rail: month-row spacer + weekday labels */}
        <div className="flex flex-col" style={{ width: 26 }}>
          <div style={{ height: 14 }} />
          <div className="flex flex-col" style={{ gap: GAP }}>
            {WEEKDAY_LABELS.map((label, i) => (
              <span
                key={i}
                className="font-mono text-[8px] uppercase tracking-[0.06em] text-faint"
                style={{ height: CELL, lineHeight: `${CELL}px` }}
              >
                {label}
              </span>
            ))}
          </div>
        </div>

        {/* month labels + week columns */}
        <div>
          <div className="flex" style={{ height: 14, gap: GAP }}>
            {grid.weeks.map((_, w) => {
              const label = grid.monthLabels.find((m) => m.colIndex === w);
              return (
                <div key={w} className="relative" style={{ width: CELL }}>
                  {label && (
                    <span className="absolute left-0 top-0 whitespace-nowrap font-mono text-[9px] uppercase tracking-[0.08em] text-dim">
                      {label.label}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex" style={{ gap: GAP }}>
            {grid.weeks.map((week, w) => (
              <div key={w} className="flex flex-col" style={{ gap: GAP }}>
                {week.map((cell) => (
                  <span
                    key={cell.key}
                    title={formatCellTitle(cell)}
                    className="rounded-[2px]"
                    style={{ width: CELL, height: CELL, ...cellStyle(color, cell.level) }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function PillarCard({
  name,
  color,
  grid,
  index,
}: {
  name: string;
  color: string;
  grid: PillarGrid;
  index: number;
}) {
  return (
    <div
      className="animate-enter rounded-md border border-edge-strong bg-card p-[18px]"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className="h-2 w-2 rounded-sm"
            style={{ background: color, boxShadow: `0 0 8px ${color}` }}
          />
          <span className="font-mono text-[13px] font-semibold uppercase tracking-[0.1em] text-ink">
            {name}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <Flame
              size={15}
              strokeWidth={2}
              style={{ color: "#fb923c", filter: "drop-shadow(0 0 6px rgba(251,146,60,.6))" }}
            />
            <span
              key={grid.currentStreak}
              className="animate-pop font-mono text-[20px] font-semibold leading-none text-ink tabular-nums"
            >
              {grid.currentStreak}
            </span>
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-dim">
              day{grid.currentStreak === 1 ? "" : "s"}
            </span>
          </div>
          <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-faint">
            Best {grid.longestStreak}
          </span>
        </div>
      </div>

      <ContributionGrid grid={grid} color={color} />

      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[9px] uppercase tracking-[0.12em] text-dim">
        <span>
          <span className="text-body">{grid.activeDays}</span> active days
        </span>
        <span>
          <span className="text-body">{grid.totalSessions}</span> sessions
        </span>
        <span>
          <span className="text-body">{grid.totalHours}h</span> logged
        </span>
      </div>
    </div>
  );
}

export default function ReviewPage() {
  const { logEntries, isLoading } = useLogEntries();
  const { applications } = useApplications();
  const today = useMemo(() => new Date(), []);

  // Applications count as activity on the APPLICATIONS pillar, on their
  // applied date — so submitting one lights up its cell here.
  const entries = useMemo(
    () => [...logEntries, ...applicationsToLogEntries(applications)],
    [logEntries, applications]
  );

  const grids = useMemo(
    () =>
      PILLAR_OPTIONS.map((p) => ({
        pillar: p,
        grid: buildPillarGrid(entries, p.value, today),
      })),
    [entries, today]
  );

  const totalActiveDays = useMemo(() => {
    const keys = new Set(entries.map((e) => e.date.slice(0, 10)));
    return keys.size;
  }, [entries]);

  return (
    <div className="mx-auto max-w-4xl px-8 pb-24 pt-8">
      <div className="animate-enter mb-[22px] flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-mono text-[11px] font-semibold uppercase tracking-[0.26em] text-dim">
            Review
          </h1>
          <p className="mt-1 font-mono text-[22px] font-semibold text-ink">PILLAR TRACKER</p>
        </div>
        <div className="flex items-center gap-2 rounded-[5px] border border-edge-soft bg-panel px-3 py-2">
          <span className="h-1.5 w-1.5 animate-blink rounded-full bg-flame shadow-[0_0_9px_#fb923c]" />
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            {totalActiveDays} days active · last 52 weeks
          </span>
        </div>
      </div>

      {isLoading ? (
        <div className="py-20 text-center font-mono text-[12px] uppercase tracking-[0.1em] text-faint">
          Loading…
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3.5">
            {grids.map(({ pillar, grid }, i) => (
              <PillarCard
                key={pillar.value}
                name={pillar.label}
                color={pillar.color}
                grid={grid}
                index={i}
              />
            ))}
          </div>

          {/* Legend */}
          <div className="mt-4 flex items-center justify-end gap-2 font-mono text-[9px] uppercase tracking-[0.12em] text-dim">
            <span>Less</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className="rounded-[2px]"
                style={{ width: CELL, height: CELL, ...cellStyle("#8b90a0", lvl as GridCell["level"]) }}
              />
            ))}
            <span>More</span>
          </div>
        </>
      )}
    </div>
  );
}
