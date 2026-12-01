"use client";

import { useMemo, useState } from "react";
import { Table2, LineChart as LineChartIcon } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { LogEntryDTO, Pillar, PILLAR_OPTIONS } from "@/lib/types";
import { differenceInCalendarDays } from "date-fns";
import { addDays, dateKey, format, toLocalDate } from "@/lib/dateUtils";
import { cn } from "@/lib/cn";

// "all" spans from the earliest logged day through today.
const RANGES = [7, 14, 30, "all"] as const;
type Range = (typeof RANGES)[number];

// Past this many days the per-point marks merge into a solid band, so the
// lines carry the shape on their own and marks only appear on hover.
const MAX_DOTTED_DAYS = 45;

// "split" draws one line per pillar; "total" collapses them into a single line
// of hours worked that day. The total is the app's own metric rather than any
// one pillar's, so it wears the flame accent instead of a pillar hue.
type Mode = "split" | "total";
const TOTAL_COLOR = "#fb923c";

// The pillar hues are fixed app-wide, and two of them (Fundamentals violet /
// Interview Prep blue) sit close enough to be hard to separate under
// deuteranopia. Five overlapping lines can't rely on hue alone, so every series
// also carries its own marker shape — the confusable pair gets circle vs.
// square, which stays legible with no color perception at all.
type MarkShape = "circle" | "square" | "triangle" | "diamond" | "cross";

const SHAPES: Record<Pillar, MarkShape> = {
  FUNDAMENTALS: "circle",
  INTERVIEW_PREP: "square",
  APPLICATIONS: "triangle",
  EXPERIENCE: "diamond",
  NETWORKING: "cross",
};

// Marks are ringed in the card surface so overlapping series stay separable
// where lines cross, instead of being outlined in a border color.
const SURFACE = "#191b20";
const DIM_OPACITY = 0.14;

function Mark({
  shape,
  cx,
  cy,
  color,
  r = 4,
  ring = 2,
}: {
  shape: MarkShape;
  cx: number;
  cy: number;
  color: string;
  r?: number;
  ring?: number;
}) {
  const paint = {
    fill: color,
    stroke: SURFACE,
    strokeWidth: ring,
    strokeLinejoin: "round" as const,
  };

  switch (shape) {
    case "circle":
      return <circle cx={cx} cy={cy} r={r} {...paint} />;
    case "square":
      return <rect x={cx - r} y={cy - r} width={r * 2} height={r * 2} rx={1} {...paint} />;
    case "triangle":
      return (
        <path
          d={`M${cx} ${cy - r * 1.2}L${cx + r * 1.15} ${cy + r * 0.85}L${cx - r * 1.15} ${cy + r * 0.85}Z`}
          {...paint}
        />
      );
    case "diamond":
      return (
        <path
          d={`M${cx} ${cy - r * 1.3}L${cx + r * 1.3} ${cy}L${cx} ${cy + r * 1.3}L${cx - r * 1.3} ${cy}Z`}
          {...paint}
        />
      );
    case "cross": {
      const a = r * 1.3;
      const t = r * 0.5;
      return (
        <path
          d={`M${cx - t} ${cy - a}h${t * 2}v${a - t}h${a - t}v${t * 2}h${-(a - t)}v${a - t}h${-t * 2}v${-(a - t)}h${-(a - t)}v${-t * 2}h${a - t}Z`}
          {...paint}
        />
      );
    }
  }
}

interface DayRow {
  key: string;
  label: string;
  total: number;
  // One numeric column per pillar, keyed by the pillar value.
  [pillar: string]: string | number;
}

export function DailyTimeChart({ entries }: { entries: LogEntryDTO[] }) {
  const [range, setRange] = useState<Range>(14);
  const [mode, setMode] = useState<Mode>("split");
  const [asTable, setAsTable] = useState(false);
  // Click-to-pin a series; hover previews it without committing.
  const [pinned, setPinned] = useState<Pillar | null>(null);
  const [hovered, setHovered] = useState<Pillar | null>(null);
  const active = hovered ?? pinned;

  const rows = useMemo<DayRow[]>(() => {
    const today = new Date();
    const todayKey = dateKey(today);
    const byKey = new Map<string, DayRow>();
    const days: DayRow[] = [];

    let span: number;
    if (range === "all") {
      // Keys are yyyy-MM-dd, so string order is date order. Future-dated
      // entries are ignored so the axis never runs past today.
      let earliest = todayKey;
      for (const entry of entries) {
        const key = entry.date.slice(0, 10);
        if (key < earliest) earliest = key;
      }
      span = differenceInCalendarDays(today, toLocalDate(earliest)) + 1;
    } else {
      span = range;
    }
    // Once the window crosses a year boundary, "MMM d" alone is ambiguous.
    const crossesYear = addDays(today, -(span - 1)).getFullYear() !== today.getFullYear();
    const labelFormat = crossesYear ? "MMM d ''yy" : "MMM d";

    for (let i = span - 1; i >= 0; i--) {
      const day = addDays(today, -i);
      const key = dateKey(day);
      const row = { key, label: format(day, labelFormat), total: 0 } as DayRow;
      // Zero is a real value here — an untouched pillar should read as a day on
      // the baseline, not as a gap in the line.
      for (const p of PILLAR_OPTIONS) row[p.value] = 0;
      byKey.set(key, row);
      days.push(row);
    }

    for (const entry of entries) {
      const row = byKey.get(entry.date.slice(0, 10));
      if (!row) continue;
      row[entry.pillar] = (row[entry.pillar] as number) + entry.durationMinutes / 60;
      row.total += entry.durationMinutes / 60;
    }

    // Round once, at the end, so a day of 20-minute sessions doesn't drift.
    for (const row of days) {
      for (const p of PILLAR_OPTIONS) {
        row[p.value] = Math.round((row[p.value] as number) * 100) / 100;
      }
      row.total = Math.round(row.total * 100) / 100;
    }
    return days;
  }, [entries, range]);

  // Window totals live in the legend so every series' magnitude is readable
  // without hovering anything.
  const totals = useMemo(() => {
    const map = new Map<Pillar, number>();
    for (const p of PILLAR_OPTIONS) {
      const sum = rows.reduce((acc, row) => acc + (row[p.value] as number), 0);
      map.set(p.value, Math.round(sum * 10) / 10);
    }
    return map;
  }, [rows]);

  // Total mode has a single series, so it gets no legend — these carry the
  // numbers instead, and "best day" is the one direct label worth surfacing.
  const summary = useMemo(() => {
    const sum = rows.reduce((acc, row) => acc + row.total, 0);
    const best = rows.reduce((acc, row) => (row.total > acc.total ? row : acc), rows[0]);
    return {
      sum: Math.round(sum * 10) / 10,
      avg: Math.round((sum / rows.length) * 10) / 10,
      best,
    };
  }, [rows]);

  const hasData = rows.some((row) => row.total > 0);
  const showDots = rows.length <= MAX_DOTTED_DAYS;
  // A pillar with nothing logged in the window would only trace the baseline
  // and bury it under markers; it stays in the legend (at 0h) but isn't drawn.
  const plotted = PILLAR_OPTIONS.filter((p) => (totals.get(p.value) ?? 0) > 0);

  return (
    <div
      className="animate-enter rounded-md border border-edge-strong bg-card p-5"
      style={{ animationDelay: "0.18s" }}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="whitespace-nowrap font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-dim">
          Time Per Day
        </h3>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <div className="inline-flex rounded border border-edge-strong bg-inset p-0.5">
            {(["split", "total"] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={cn(
                  "rounded-sm px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors",
                  mode === m ? "bg-flame text-panel" : "text-muted hover:text-ink"
                )}
              >
                {m === "split" ? "Split" : "Total"}
              </button>
            ))}
          </div>
          <div className="inline-flex rounded border border-edge-strong bg-inset p-0.5">
            {RANGES.map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={cn(
                  "rounded-sm px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors",
                  range === r ? "bg-flame text-panel" : "text-muted hover:text-ink"
                )}
              >
                {r === "all" ? "All" : `${r}D`}
              </button>
            ))}
          </div>
          <button
            onClick={() => setAsTable((v) => !v)}
            title={asTable ? "Show chart" : "Show table"}
            aria-label={asTable ? "Show chart" : "Show table"}
            className="rounded border border-edge-strong bg-inset p-1.5 text-muted transition-colors hover:text-ink"
          >
            {asTable ? <LineChartIcon size={13} /> : <Table2 size={13} />}
          </button>
        </div>
      </div>

      {!hasData ? (
        <p className="py-16 text-center font-mono text-[11px] uppercase tracking-[0.1em] text-faint">
          {range === "all" ? "No time logged yet" : `No time logged in the last ${range} days`}
        </p>
      ) : asTable ? (
        <div className="max-h-[300px] overflow-auto">
          <table className="w-full border-collapse font-mono text-[11px]">
            <thead className="sticky top-0 bg-card">
              <tr className="text-left">
                <th className="border-b border-edge-strong py-1.5 pr-3 font-semibold uppercase tracking-[0.12em] text-dim">
                  Day
                </th>
                {PILLAR_OPTIONS.map((p) => (
                  <th
                    key={p.value}
                    className="border-b border-edge-strong py-1.5 pr-3 text-right font-semibold uppercase tracking-[0.12em] text-dim"
                  >
                    {p.label}
                  </th>
                ))}
                <th className="border-b border-edge-strong py-1.5 text-right font-semibold uppercase tracking-[0.12em] text-dim">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {[...rows].reverse().map((row) => (
                <tr key={row.key}>
                  <td className="whitespace-nowrap border-b border-edge-faint py-1.5 pr-3 text-body">
                    {row.label}
                  </td>
                  {PILLAR_OPTIONS.map((p) => (
                    <td
                      key={p.value}
                      className={cn(
                        "border-b border-edge-faint py-1.5 pr-3 text-right tabular-nums",
                        (row[p.value] as number) > 0 ? "text-body" : "text-faint"
                      )}
                    >
                      {row[p.value]}
                    </td>
                  ))}
                  <td className="border-b border-edge-faint py-1.5 text-right tabular-nums text-ink">
                    {row.total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={rows} margin={{ top: 10, right: 10, bottom: 0, left: -14 }}>
              <defs>
                {/* Fills fade to nothing at the baseline so overlapping
                    series tint the plot without muddying each other. */}
                {[{ id: "total", color: TOTAL_COLOR }, ...PILLAR_OPTIONS.map((p) => ({ id: p.value, color: p.color }))].map(
                  (g) => (
                    <linearGradient key={g.id} id={`dtc-fill-${g.id}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={g.color} stopOpacity={0.32} />
                      <stop offset="100%" stopColor={g.color} stopOpacity={0} />
                    </linearGradient>
                  )
                )}
              </defs>
              <CartesianGrid stroke="#22242b" strokeDasharray="3 5" strokeWidth={1} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: "#6b7080", fontSize: 10 }}
                tickLine={false}
                axisLine={{ stroke: "#2a2c33" }}
                minTickGap={24}
                tickMargin={8}
              />
              <YAxis
                tick={{ fill: "#6b7080", fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                width={46}
                allowDecimals={false}
                tickFormatter={(v: number) => `${v}h`}
              />
              <Tooltip
                cursor={{ stroke: "#3f4250", strokeWidth: 1 }}
                content={(props) => {
                  const { active: isActive, payload, label } = props;
                  if (!isActive || !payload?.length) return null;
                  // Read the breakdown off the row rather than the payload, so
                  // total mode — where only the "total" series is plotted —
                  // still gets to show what made the day up.
                  const row = payload[0].payload as DayRow;
                  const items = PILLAR_OPTIONS.map((p) => ({
                    meta: p,
                    value: row[p.value] as number,
                  }))
                    .filter((item) => item.value > 0)
                    .sort((a, b) => b.value - a.value);

                  const breakdown = (
                    <div className="space-y-1">
                      {items.map((item) => (
                        <div key={item.meta.value} className="flex items-center gap-2">
                          <span
                            className="h-0.5 w-3 shrink-0 rounded-full"
                            style={{ background: item.meta.color }}
                          />
                          <span className="tabular-nums font-semibold text-ink">{item.value}h</span>
                          <span className="ml-auto pl-2 uppercase text-muted">
                            {item.meta.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  );

                  return (
                    <div className="rounded border border-edge-strong bg-panel px-2.5 py-2 font-mono text-[11px] shadow-lg">
                      <p className="mb-1.5 uppercase tracking-[0.12em] text-dim">{String(label)}</p>
                      {items.length === 0 ? (
                        <p className="text-faint">Nothing logged</p>
                      ) : mode === "total" ? (
                        <>
                          <p className="mb-1.5 font-semibold tabular-nums text-[15px] text-ink">
                            {row.total}h
                            <span className="ml-1.5 text-[10px] font-normal uppercase tracking-[0.12em] text-dim">
                              total
                            </span>
                          </p>
                          <div className="border-t border-edge-faint pt-1.5">{breakdown}</div>
                        </>
                      ) : (
                        breakdown
                      )}
                    </div>
                  );
                }}
              />
              {mode === "total" ? (
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Total"
                  stroke={TOTAL_COLOR}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="url(#dtc-fill-total)"
                  animationDuration={500}
                  dot={({ cx, cy, payload }) =>
                    !showDots || cx == null || cy == null || !(payload as DayRow).total ? (
                      <g />
                    ) : (
                      <Mark shape="circle" cx={cx} cy={cy} color={TOTAL_COLOR} />
                    )
                  }
                  activeDot={({ cx, cy }) =>
                    cx == null || cy == null ? (
                      <g />
                    ) : (
                      <Mark shape="circle" cx={cx} cy={cy} color={TOTAL_COLOR} r={6} ring={2.5} />
                    )
                  }
                />
              ) : (
                plotted.map((p) => {
                  const dimmed = active !== null && active !== p.value;
                  const focused = active === p.value;
                  const opacity = dimmed ? DIM_OPACITY : 1;
                  return (
                    <Area
                      key={p.value}
                      type="monotone"
                      dataKey={p.value}
                      name={p.label}
                      stroke={p.color}
                      strokeWidth={focused ? 2.5 : 2}
                      strokeOpacity={opacity}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill={`url(#dtc-fill-${p.value})`}
                      // With several series the fills only tint; the focused
                      // series gets the full gradient so it lifts off the rest.
                      fillOpacity={dimmed ? 0 : focused ? 1 : 0.35}
                      animationDuration={500}
                      dot={({ cx, cy, payload }) =>
                        !showDots ||
                        cx == null ||
                        cy == null ||
                        !((payload as DayRow)[p.value] as number) ? (
                          <g />
                        ) : (
                          <g opacity={opacity}>
                            <Mark shape={SHAPES[p.value]} cx={cx} cy={cy} color={p.color} />
                          </g>
                        )
                      }
                      activeDot={({ cx, cy }) =>
                        cx == null || cy == null ? (
                          <g />
                        ) : (
                          <g opacity={opacity}>
                            <Mark
                              shape={SHAPES[p.value]}
                              cx={cx}
                              cy={cy}
                              color={p.color}
                              r={6}
                              ring={2.5}
                            />
                          </g>
                        )
                      }
                    />
                  );
                })
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {hasData && mode === "total" && (
        <div className="mt-3 flex flex-wrap items-center gap-x-7 gap-y-1.5 border-t border-edge-faint pt-3">
          {[
            { label: "Total", value: `${summary.sum}h` },
            { label: "Avg / day", value: `${summary.avg}h` },
            { label: "Best day", value: `${summary.best.total}h`, hint: summary.best.label },
          ].map((stat) => (
            <div key={stat.label} className="flex items-baseline gap-2 font-mono">
              <span className="text-[10px] uppercase tracking-[0.1em] text-dim">{stat.label}</span>
              <span className="text-[13px] font-semibold tabular-nums text-ink">{stat.value}</span>
              {stat.hint && (
                <span className="text-[10px] uppercase tracking-[0.1em] text-muted">
                  {stat.hint}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {hasData && mode === "split" && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-edge-faint pt-3">
          {PILLAR_OPTIONS.map((p) => {
            // Unplotted (0h) pillars read as muted too, so the legend matches the plot.
            const dimmed =
              (active !== null && active !== p.value) || !plotted.some((q) => q.value === p.value);
            return (
              <button
                key={p.value}
                onClick={() => setPinned((cur) => (cur === p.value ? null : p.value))}
                onMouseEnter={() => setHovered(p.value)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(p.value)}
                onBlur={() => setHovered(null)}
                aria-pressed={pinned === p.value}
                className={cn(
                  "flex items-center gap-2 rounded-sm font-mono text-[10px] uppercase tracking-[0.1em] transition-opacity",
                  dimmed ? "opacity-40" : "opacity-100"
                )}
              >
                <svg width={14} height={14} viewBox="0 0 14 14" aria-hidden className="shrink-0">
                  <line
                    x1={0}
                    y1={7}
                    x2={14}
                    y2={7}
                    stroke={p.color}
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                  <Mark shape={SHAPES[p.value]} cx={7} cy={7} color={p.color} r={3.5} ring={1.5} />
                </svg>
                <span className="text-body">{p.label}</span>
                <span className="tabular-nums text-muted">{totals.get(p.value)}h</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
