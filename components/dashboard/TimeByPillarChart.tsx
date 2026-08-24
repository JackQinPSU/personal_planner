"use client";

import { useMemo, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { LogEntryDTO, PILLAR_OPTIONS } from "@/lib/types";
import { dateKey, getWeekDays } from "@/lib/dateUtils";
import { cn } from "@/lib/cn";

type Period = "today" | "week";

export function TimeByPillarChart({ entries }: { entries: LogEntryDTO[] }) {
  const [period, setPeriod] = useState<Period>("week");

  const data = useMemo(() => {
    const keys = new Set(
      period === "today" ? [dateKey(new Date())] : getWeekDays(new Date()).map(dateKey)
    );
    const minutesByPillar = new Map<string, number>();
    for (const entry of entries) {
      if (!keys.has(entry.date.slice(0, 10))) continue;
      minutesByPillar.set(
        entry.pillar,
        (minutesByPillar.get(entry.pillar) ?? 0) + entry.durationMinutes
      );
    }
    return PILLAR_OPTIONS.map((p) => ({
      id: p.value,
      name: p.label,
      color: p.color,
      hours: Math.round(((minutesByPillar.get(p.value) ?? 0) / 60) * 10) / 10,
    })).filter((d) => d.hours > 0);
  }, [entries, period]);

  const totalHours = data.reduce((sum, d) => sum + d.hours, 0);

  return (
    <div
      className="animate-enter rounded-md border border-edge-strong bg-card p-5"
      style={{ animationDelay: "0.22s" }}
    >
      <div className="mb-3.5 flex items-center justify-between">
        <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-dim">
          Time by Pillar
        </h3>
        <div className="inline-flex rounded border border-edge-strong bg-inset p-0.5">
          {(["today", "week"] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn(
                "rounded-sm px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors",
                period === p ? "bg-flame text-panel" : "text-muted hover:text-ink"
              )}
            >
              {p === "today" ? "Today" : "Week"}
            </button>
          ))}
        </div>
      </div>

      {data.length === 0 ? (
        <p className="py-10 text-center font-mono text-[11px] uppercase tracking-[0.1em] text-faint">
          No time logged {period === "today" ? "today" : "this week"}
        </p>
      ) : (
        <div className="flex items-center gap-5">
          <div className="relative h-40 w-40 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="hours"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={70}
                  paddingAngle={2}
                  strokeWidth={0}
                >
                  {data.map((d) => (
                    <Cell key={d.id} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [`${value}h`, ""]}
                  contentStyle={{
                    fontSize: 11,
                    borderRadius: 4,
                    background: "#131417",
                    border: "1px solid #2a2c33",
                    color: "#f4f4f5",
                  }}
                  itemStyle={{ color: "#f4f4f5" }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-[22px] font-semibold tabular-nums text-ink">
                {Math.round(totalHours * 10) / 10}h
              </span>
              <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-dim">total</span>
            </div>
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            {data.map((d) => (
              <div
                key={d.id}
                className="-mx-1.5 flex items-center gap-2.5 rounded-sm px-1.5 py-1 font-mono text-[11px] transition-[background,transform] duration-200 hover:translate-x-0.5 hover:bg-hover-strong"
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-sm"
                  style={{ background: d.color, boxShadow: `0 0 8px ${d.color}` }}
                />
                <span className="truncate uppercase text-body">{d.name}</span>
                <span className="ml-auto shrink-0 tabular-nums text-muted">{d.hours}h</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
