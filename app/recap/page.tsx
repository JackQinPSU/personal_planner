"use client";

import { Suspense, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useFocusResults,
  useFocusTargets,
  useLogEntries,
  useRecapNote,
} from "@/lib/hooks";
import {
  PeriodKind,
  buildMonthlyScoreboard,
  buildWeeklyScoreboard,
  periodRange,
  resolveTargets,
  shiftPeriod,
} from "@/lib/focus";
import { dateKey, toLocalDate } from "@/lib/dateUtils";
import { FocusArea } from "@/lib/types";
import { RecapHeader } from "@/components/recap/RecapHeader";
import { WeeklyScoreboardCard } from "@/components/recap/WeeklyScoreboard";
import { MonthlyScoreboardCard } from "@/components/recap/MonthlyScoreboard";
import { FocusResults } from "@/components/recap/FocusResults";
import { NextPeriodNote } from "@/components/recap/NextPeriodNote";
import { BackfillPanel } from "@/components/recap/BackfillPanel";

function RecapContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const kind: PeriodKind = searchParams.get("period") === "month" ? "month" : "week";
  const dateParam = searchParams.get("date");
  const anchor = useMemo(() => (dateParam ? toLocalDate(dateParam) : new Date()), [dateParam]);
  // One fixed "now" per render pass, so the pace line and the elapsed-day count
  // cannot disagree with each other.
  const today = useMemo(() => new Date(), []);

  // Unbounded on purpose: the monthly view compares against the previous month,
  // so the page needs more history than the window it renders.
  const { logEntries, isLoading: entriesLoading, mutate: mutateEntries } = useLogEntries();
  const { focusTargets, isLoading: targetsLoading } = useFocusTargets();

  const range = useMemo(() => periodRange(kind, anchor), [kind, anchor]);
  const targets = useMemo(() => resolveTargets(focusTargets), [focusTargets]);

  const storedPeriod = kind === "week" ? "WEEK" : "MONTH";
  const { focusResults, mutate: mutateResults } = useFocusResults(storedPeriod, range.startKey);
  const { recapNote, mutate: mutateNote } = useRecapNote(storedPeriod, range.startKey);

  const weekly = useMemo(
    () => buildWeeklyScoreboard({ entries: logEntries, targets, range, today }),
    [logEntries, targets, range, today]
  );
  const monthly = useMemo(
    () => buildMonthlyScoreboard({ entries: logEntries, targets, range, today }),
    [logEntries, targets, range, today]
  );

  const isCurrent = periodRange(kind, today).startKey === range.startKey;
  const loading = entriesLoading || targetsLoading;

  function navigate(nextKind: PeriodKind, nextAnchor: Date) {
    const params = new URLSearchParams();
    params.set("period", nextKind);
    params.set("date", dateKey(nextAnchor));
    router.replace(`/recap?${params.toString()}`);
  }

  const saveResult = useCallback(
    async (area: FocusArea, values: { deliverable: string; blocker: string; nextAction: string }) => {
      const res = await fetch("/api/focus-results", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          period: storedPeriod,
          periodStart: range.startKey,
          focusArea: area,
          ...values,
        }),
      });
      if (!res.ok) return;
      const saved = await res.json();
      mutateResults([...focusResults.filter((r) => r.focusArea !== area), saved], {
        revalidate: false,
      });
    },
    [storedPeriod, range.startKey, focusResults, mutateResults]
  );

  const saveNote = useCallback(
    async (value: string) => {
      const res = await fetch("/api/recap-notes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          period: storedPeriod,
          periodStart: range.startKey,
          nextPeriod: value,
        }),
      });
      if (!res.ok) return;
      mutateNote([await res.json()], { revalidate: false });
    },
    [storedPeriod, range.startKey, mutateNote]
  );

  // Backfill writes the focus area onto existing sessions and changes nothing
  // else about them — the pillar, duration, task and output are untouched.
  const assignFocus = useCallback(
    async (ids: string[], area: FocusArea) => {
      await Promise.all(
        ids.map((id) =>
          fetch(`/api/log-entries/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ focusArea: area }),
          })
        )
      );
      const assigned = new Set(ids);
      mutateEntries(
        logEntries.map((e) => (assigned.has(e.id) ? { ...e, focusArea: area } : e)),
        { revalidate: false }
      );
    },
    [logEntries, mutateEntries]
  );

  return (
    <div className="mx-auto max-w-5xl px-8 pb-24 pt-8">
      <RecapHeader
        range={range}
        isCurrent={isCurrent}
        onKindChange={(next) => navigate(next, anchor)}
        onStep={(delta) => navigate(kind, shiftPeriod(range, delta))}
        onNow={() => navigate(kind, today)}
      />

      {loading ? (
        <div className="py-20 text-center font-mono text-[12px] uppercase tracking-[0.1em] text-faint">
          Loading…
        </div>
      ) : (
        <div className="flex flex-col gap-3.5">
          {kind === "week" ? (
            <WeeklyScoreboardCard weekly={weekly} />
          ) : (
            <MonthlyScoreboardCard monthly={monthly} />
          )}

          <FocusResults
            results={focusResults}
            periodLabel={kind}
            onSave={saveResult}
          />

          {kind === "month" && (
            <NextPeriodNote
              note={recapNote}
              title="Next month"
              hint="goals or adjustments to carry forward"
              placeholder="Shift 2h/week from AI Infra to research until the reduction benchmark is done."
              onSave={saveNote}
            />
          )}

          <BackfillPanel
            entries={logEntries}
            startKey={range.startKey}
            endKey={range.endKey}
            onAssign={assignFocus}
          />
        </div>
      )}
    </div>
  );
}

export default function RecapPage() {
  return (
    <Suspense fallback={null}>
      <RecapContent />
    </Suspense>
  );
}
