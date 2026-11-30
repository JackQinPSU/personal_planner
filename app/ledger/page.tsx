"use client";

import { Suspense, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useApplications, useDayRatings, useLogEntries } from "@/lib/hooks";
import { DayRatingPicker } from "@/components/ledger/DayRatingPicker";
import { QuickAddEntry } from "@/components/ledger/QuickAddEntry";
import { EntryList } from "@/components/ledger/EntryList";
import { WeeklyPillarProgress } from "@/components/ledger/WeeklyPillarProgress";
import { NeglectedPillarWarning } from "@/components/ledger/NeglectedPillarWarning";
import { TodaysFocus } from "@/components/ledger/TodaysFocus";
import { ActivityStrip } from "@/components/ledger/ActivityStrip";
import {
  activeDateKeys,
  activityLogEntries,
  computeStreak,
  dayIntensityBreakdown,
  neglectedPillars,
  weeklyPillarStats,
} from "@/lib/ledgerStats";
import { addDays, dateKey, getWeekDays, isSameDay, toLocalDate } from "@/lib/dateUtils";
import { DayRatingValue, FocusArea, Pillar } from "@/lib/types";

function LedgerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dateParam = searchParams.get("date");
  const selectedDate = useMemo(
    () => (dateParam ? toLocalDate(dateParam) : new Date()),
    [dateParam]
  );
  const today = new Date();

  // Unbounded on purpose: streaks and neglected-pillar detection need full
  // history or they'd silently shrink/miss once data ages past a cutoff.
  const { logEntries, mutate: mutateEntries } = useLogEntries();
  const { dayRatings, mutate: mutateRatings } = useDayRatings();
  const { applications } = useApplications();

  const selectedKey = dateKey(selectedDate);

  // Applications count as APPLICATIONS-pillar activity on their applied date.
  // Merge them in (read-only) alongside real log entries everywhere activity
  // is summarized: the day's list, weekly pillar hours, and neglect timers.
  const derivedEntries = useMemo(() => activityLogEntries(applications), [applications]);
  const allActivity = useMemo(() => [...logEntries, ...derivedEntries], [logEntries, derivedEntries]);

  const selectedEntries = useMemo(
    () =>
      allActivity
        .filter((e) => e.date.slice(0, 10) === selectedKey)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [allActivity, selectedKey]
  );

  const selectedRating = useMemo(
    () => dayRatings.find((r) => r.date.slice(0, 10) === selectedKey) ?? null,
    [dayRatings, selectedKey]
  );

  // Push/maintain for the day is a read of what was actually logged, not a
  // recommendation and not a per-session choice: each pillar's sessions are
  // summed and the total decides — see dayIntensityBreakdown. Fed from the same
  // merged activity as the entry list, so submitted applications count toward
  // the APPLICATIONS pillar's day here too.
  const dayFocus = useMemo(
    () => dayIntensityBreakdown(selectedEntries, selectedDate),
    [selectedEntries, selectedDate]
  );

  const weekDays = useMemo(() => getWeekDays(selectedDate), [selectedDate]);
  const stats = useMemo(() => weeklyPillarStats(allActivity, weekDays), [allActivity, weekDays]);
  const neglected = useMemo(() => neglectedPillars(allActivity, 7), [allActivity]);

  const keys = useMemo(
    () => activeDateKeys(logEntries, dayRatings, applications),
    [logEntries, dayRatings, applications]
  );
  const streak = useMemo(() => computeStreak(keys), [keys]);

  function setDate(d: Date) {
    const params = new URLSearchParams(searchParams);
    params.set("date", dateKey(d));
    router.replace(`/ledger?${params.toString()}`);
  }

  async function handleAddEntry(data: {
    pillar: Pillar;
    task: string;
    durationMinutes: number;
    output: string | null;
    focusArea: FocusArea | null;
  }) {
    const res = await fetch("/api/log-entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, date: selectedKey }),
    });
    const created = await res.json();
    mutateEntries([created, ...logEntries], { revalidate: false });
  }

  // Reclassifying a session touches nothing but its focus area — the pillar,
  // duration and output are exactly as logged.
  async function handleSetFocusArea(id: string, focusArea: FocusArea | null) {
    mutateEntries(
      logEntries.map((e) => (e.id === id ? { ...e, focusArea } : e)),
      { revalidate: false }
    );
    await fetch(`/api/log-entries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ focusArea }),
    });
  }

  async function handleDeleteEntry(id: string) {
    mutateEntries(
      logEntries.filter((e) => e.id !== id),
      { revalidate: false }
    );
    await fetch(`/api/log-entries/${id}`, { method: "DELETE" });
  }

  async function handleSetRating(rating: DayRatingValue, note: string | null) {
    const res = await fetch(`/api/day-ratings/${selectedKey}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating, note }),
    });
    const updated = await res.json();
    mutateRatings(
      [updated, ...dayRatings.filter((r) => r.date.slice(0, 10) !== selectedKey)],
      { revalidate: false }
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-8 pb-24 pt-8">
      <div className="animate-enter mb-[18px] flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-mono text-[11px] font-semibold uppercase tracking-[0.26em] text-dim">
            Ledger
          </h1>
          <p className="mt-1 font-mono text-[22px] font-semibold text-ink">
            {(isSameDay(selectedDate, today)
              ? "Today"
              : selectedDate.toLocaleDateString(undefined, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })
            ).toUpperCase()}
          </p>
        </div>
        <div className="flex items-center overflow-hidden rounded border border-edge-strong bg-panel">
          <button
            onClick={() => setDate(addDays(selectedDate, -1))}
            className="p-2 text-muted transition-colors hover:bg-hover hover:text-ink"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            onClick={() => setDate(new Date())}
            className="border-x border-edge-strong px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted transition-colors hover:bg-hover hover:text-ink"
          >
            Today
          </button>
          <button
            onClick={() => setDate(addDays(selectedDate, 1))}
            className="p-2 text-muted transition-colors hover:bg-hover hover:text-ink"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      <div className="space-y-3.5">
        <ActivityStrip activeKeys={keys} streak={streak} />
        <NeglectedPillarWarning neglected={neglected} />
        <TodaysFocus breakdown={dayFocus} isToday={isSameDay(selectedDate, today)} />
        <WeeklyPillarProgress stats={stats} />
        <DayRatingPicker rating={selectedRating} onSet={handleSetRating} />
        <QuickAddEntry
          allEntries={logEntries}
          dayEntries={selectedEntries}
          onAdd={handleAddEntry}
        />
        <div className="rounded-md border border-edge-strong bg-card p-[18px]">
          <h3 className="mb-3.5 font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-dim">
            {isSameDay(selectedDate, today) ? "Today's entries" : "Entries"}
          </h3>
          <EntryList
            entries={selectedEntries}
            onDelete={handleDeleteEntry}
            onSetFocusArea={handleSetFocusArea}
          />
        </div>
      </div>
    </div>
  );
}

export default function LedgerPage() {
  return (
    <Suspense fallback={null}>
      <LedgerContent />
    </Suspense>
  );
}
