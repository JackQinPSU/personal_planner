"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useApplications, useDayRatings, useLogEntries, useTodos } from "@/lib/hooks";
import { Pillar } from "@/lib/types";
import { StatsCards } from "@/components/dashboard/StatsCards";
import { TodoList } from "@/components/dashboard/TodoList";
import { TodaySessions } from "@/components/dashboard/TodaySessions";
import { TimeByPillarChart } from "@/components/dashboard/TimeByPillarChart";
import { DailyTimeChart } from "@/components/dashboard/DailyTimeChart";
import { LedgerCard } from "@/components/dashboard/LedgerCard";
import { MomentumBar } from "@/components/dashboard/MomentumBar";
import { activityLogEntries } from "@/lib/ledgerStats";

export default function Home() {
  const { applications, isLoading: loadingApps } = useApplications();
  // Unbounded on purpose: streaks and lifetime XP must see full history,
  // not just a recent window, or they'd silently shrink as data ages out.
  const { logEntries, isLoading: loadingEntries } = useLogEntries();
  const { dayRatings } = useDayRatings();
  const { todos, mutate: mutateTodos } = useTodos();

  const loading = loadingApps || loadingEntries;

  async function addTodo(data: { text: string; pillar: Pillar | null }) {
    await fetch("/api/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    await mutateTodos();
  }

  // Resolves only once the row is gone server-side, which is what lets the
  // card hold its completion animation until the write has actually landed.
  async function completeTodo(id: string) {
    const res = await fetch(`/api/todos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: true }),
    });
    if (!res.ok) throw new Error("Failed to complete todo");
    await mutateTodos();
  }

  async function deleteTodo(id: string) {
    await fetch(`/api/todos/${id}`, { method: "DELETE" });
    await mutateTodos();
  }

  // Applications count as pillar activity on their dates, so the
  // ledger-driven sections below see them alongside real sessions.
  const activity = useMemo(
    () => [...logEntries, ...activityLogEntries(applications)],
    [logEntries, applications]
  );

  const dateUpper = new Date()
    .toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })
    .toUpperCase();

  return (
    <div className="mx-auto max-w-6xl px-8 pb-24 pt-8">
      <div className="animate-enter mb-[22px] flex items-end justify-between gap-4">
        <div>
          <h1 className="font-mono text-[11px] font-semibold uppercase tracking-[0.26em] text-dim">
            Dashboard
          </h1>
          <p className="mt-1 font-mono text-[22px] font-semibold tracking-[0.02em] text-ink">
            {dateUpper}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center font-mono text-[12px] uppercase tracking-[0.1em] text-faint">
          Loading…
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <MomentumBar
            logEntries={logEntries}
            applications={applications}
            dayRatings={dayRatings}
          />

          <TodoList
            todos={todos}
            onAdd={addTodo}
            onComplete={completeTodo}
            onDelete={deleteTodo}
          />

          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-dim">
                Application Funnel
              </h2>
              <Link
                href="/applications"
                className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-dim transition-colors hover:text-ink"
              >
                View applications
                <ArrowUpRight size={12} />
              </Link>
            </div>
            <StatsCards applications={applications} />
          </section>

          <LedgerCard
            logEntries={logEntries}
            dayRatings={dayRatings}
            applications={applications}
          />

          <DailyTimeChart entries={activity} />

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <TodaySessions entries={activity} />
            <TimeByPillarChart entries={activity} />
          </section>
        </div>
      )}
    </div>
  );
}
