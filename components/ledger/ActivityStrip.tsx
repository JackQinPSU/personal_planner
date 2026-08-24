"use client";

import { Flame } from "lucide-react";
import { addDays, dateKey, isSameDay } from "@/lib/dateUtils";

const DAYS_SHOWN = 14;

export function ActivityStrip({
  activeKeys,
  streak,
}: {
  activeKeys: Set<string>;
  streak: number;
}) {
  const today = new Date();
  const days = Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(today, i - (DAYS_SHOWN - 1)));

  return (
    <div className="rounded-md border border-edge-strong bg-card p-[18px]">
      <div className="mb-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="animate-flicker flex">
            <Flame
              size={22}
              strokeWidth={2}
              style={{ color: "#fb923c", filter: "drop-shadow(0 0 10px rgba(251,146,60,.6))" }}
            />
          </span>
          <p className="font-mono text-[15px] font-semibold tracking-[0.06em] text-ink">
            <span key={streak} className="animate-pop inline-block tabular-nums">
              {streak}
            </span>{" "}
            <span className="text-body">
              active day{streak === 1 ? "" : "s"} in a row
            </span>
          </p>
        </div>
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-faint">
          Last {DAYS_SHOWN} days
        </span>
      </div>
      <div className="flex items-center gap-[5px]">
        {days.map((day) => {
          const active = activeKeys.has(dateKey(day));
          const isToday = isSameDay(day, today);
          return (
            <div
              key={dateKey(day)}
              title={day.toLocaleDateString()}
              className="h-[26px] flex-1 rounded-sm transition-[background,box-shadow,transform] duration-300 hover:-translate-y-0.5"
              style={{
                background: active ? "#fb923c" : "#22242b",
                boxShadow: active
                  ? "0 0 10px rgba(251,146,60,.45)"
                  : isToday
                    ? "inset 0 0 0 1px #4b5060"
                    : "none",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
