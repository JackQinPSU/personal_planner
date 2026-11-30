import { describe, expect, it } from "vitest";
import { buildWeeklyReport } from "@/lib/weeklyReport";
import { getWeekDays } from "@/lib/dateUtils";
import { entry } from "./helpers";

// Sun Nov 29 – Sat Dec 5, 2026
const days = getWeekDays(new Date(2026, 10, 30));

function timed(date: string, start: string, end: string, init: Parameters<typeof entry>[0]) {
  const e = entry(init);
  const [y, m, d] = date.split("-").map(Number);
  const at = (hhmm: string) => {
    const [h, min] = hhmm.split(":").map(Number);
    return new Date(y, m - 1, d, h, min).toISOString();
  };
  return { ...e, startedAt: at(start), endedAt: at(end) };
}

describe("weekly report", () => {
  const entries = [
    timed("2026-11-30", "09:05", "10:30", {
      date: "2026-11-30",
      minutes: 75,
      task: "Allocator",
      focusArea: "ai_infra",
    }),
    { ...entry({ date: "2026-11-30", minutes: 30, pillar: "INTERVIEW_PREP", task: "LC 42" }), output: "solved\nwith two pointers" },
    entry({ date: "2026-11-28", minutes: 600, task: "last week" }),
    entry({ date: "2026-12-06", minutes: 600, task: "next week" }),
  ];
  const { markdown, filename } = buildWeeklyReport(entries, days, "America/Los_Angeles");

  it("covers only the given week", () => {
    expect(filename).toBe("week-report-2026-11-29-to-2026-12-05.md");
    expect(markdown).toContain("Total logged: **1h 45m** across 2 sessions");
    expect(markdown).not.toContain("last week");
    expect(markdown).not.toContain("next week");
  });

  it("lists each session with time, tags, task and output", () => {
    expect(markdown).toContain("- 09:05–10:30 (1h 15m) · [Fundamentals, AI Infra Learning] Allocator");
    expect(markdown).toMatch(/- no time \(30m\) · \[Interview Prep\] LC 42 — solved with two pointers/);
  });

  it("orders sessions by start time and shows empty days", () => {
    expect(markdown).toContain("### Mon, Nov 30 — 1h 45m");
    expect(markdown).toContain("### Sun, Nov 29 — 0m\n- Nothing logged");
    expect(markdown).toContain("Sessions with start/end times: 1 of 2");
  });

  it("totals by pillar and focus area", () => {
    expect(markdown).toContain("| Fundamentals | 1h 15m | 1 | 71% |");
    expect(markdown).toContain("| Interview Prep | 30m | 1 | 29% |");
    expect(markdown).toContain("## Time by focus area");
  });
});
