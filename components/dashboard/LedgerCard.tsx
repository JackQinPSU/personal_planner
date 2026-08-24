"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowUpRight, Flame } from "lucide-react";
import { ApplicationDTO, DayRatingDTO, LogEntryDTO } from "@/lib/types";
import {
  activeDateKeys,
  applicationsToLogEntries,
  computeStreak,
  neglectedPillars,
  weeklyPillarStats,
} from "@/lib/ledgerStats";
import { getWeekDays } from "@/lib/dateUtils";
import { WeeklyPillarProgress } from "@/components/ledger/WeeklyPillarProgress";
import { NeglectedPillarWarning } from "@/components/ledger/NeglectedPillarWarning";

export function LedgerCard({
  logEntries,
  dayRatings,
  applications,
}: {
  logEntries: LogEntryDTO[];
  dayRatings: DayRatingDTO[];
  applications: ApplicationDTO[];
}) {
  const weekDays = useMemo(() => getWeekDays(new Date()), []);
  const allActivity = useMemo(
    () => [...logEntries, ...applicationsToLogEntries(applications)],
    [logEntries, applications]
  );
  const stats = useMemo(() => weeklyPillarStats(allActivity, weekDays), [allActivity, weekDays]);
  const neglected = useMemo(() => neglectedPillars(allActivity, 7), [allActivity]);
  const streak = useMemo(() => {
    const keys = activeDateKeys(logEntries, dayRatings, applications);
    return computeStreak(keys);
  }, [logEntries, dayRatings, applications]);

  const ticks = Array.from({ length: 14 }, (_, i) => i >= 14 - Math.min(14, streak));

  return (
    <div
      className="animate-enter relative overflow-hidden rounded-md border border-edge-strong bg-card p-5"
      style={{ animationDelay: "0.1s" }}
    >
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-dim">
          Ledger
        </h3>
        <Link
          href="/ledger"
          className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-dim transition-colors hover:text-ink"
        >
          Open ledger
          <ArrowUpRight size={12} />
        </Link>
      </div>

      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[250px_minmax(0,1fr)]">
        <div>
          <div className="mb-3 flex items-center gap-3">
            <span className="animate-flicker flex">
              <Flame
                size={32}
                strokeWidth={2}
                style={{ color: "#fb923c", filter: "drop-shadow(0 0 11px rgba(251,146,60,.6))" }}
              />
            </span>
            <p
              key={streak}
              className="animate-pop font-mono text-[42px] font-semibold leading-none tabular-nums text-ink"
            >
              {streak}
            </p>
            <p className="font-mono text-[10px] uppercase leading-[1.4] tracking-[0.12em] text-dim">
              days
              <br />
              in a row
            </p>
          </div>
          <div className="mb-3.5 flex gap-[3px]">
            {ticks.map((on, i) => (
              <span
                key={i}
                className="h-6 flex-1 rounded-sm transition-[background,box-shadow] duration-300"
                style={{
                  background: on ? "#fb923c" : "#22242b",
                  boxShadow: on ? "0 0 10px rgba(251,146,60,.45)" : "none",
                }}
              />
            ))}
          </div>
          {neglected.length > 0 && (
            <div className="mb-3.5">
              <NeglectedPillarWarning neglected={neglected} />
            </div>
          )}
          <Link
            href="/ledger"
            className="flex w-full items-center justify-center rounded border border-flame bg-flame/[0.12] px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-flame-light transition-[background,transform,box-shadow] duration-150 hover:-translate-y-px hover:bg-flame/[0.22] hover:shadow-[0_0_20px_rgba(251,146,60,0.32)] active:scale-[0.98]"
          >
            + Log it
          </Link>
        </div>
        <WeeklyPillarProgress stats={stats} compact />
      </div>
    </div>
  );
}
