import { describe, expect, it } from "vitest";
import {
  buildMonthlyScoreboard,
  monthlyTargetHours,
  periodRange,
  resolveTargets,
  weeksOfMonth,
} from "@/lib/focus";
import { DEFAULT_WEEKLY_TARGET_HOURS, FocusTargets, LogEntryDTO } from "@/lib/types";
import { hours, localDay } from "./helpers";

// August 2026 is 31 days. Aug 1 is a Saturday, so its Mondays are the 3rd,
// 10th, 17th, 24th and 31st — the last of which runs into September.
function monthly(
  entries: LogEntryDTO[],
  today: string,
  anchor = "2026-08-15",
  targets: FocusTargets = DEFAULT_WEEKLY_TARGET_HOURS
) {
  return buildMonthlyScoreboard({
    entries,
    targets,
    range: periodRange("month", localDay(anchor)),
    today: localDay(today),
  });
}

/** A week that meets 8 / 3 / 7 exactly, starting on the given Monday. */
function fullWeek(monday: string): LogEntryDTO[] {
  return [
    hours(monday, "ai_infra", 8),
    hours(monday, "open_source", 3),
    hours(monday, "sat_research", 7),
  ];
}

describe("monthly target", () => {
  it("prorates the weekly goal by the month's real length", () => {
    expect(monthlyTargetHours(18, 31)).toBeCloseTo((18 * 31) / 7, 10);
    expect(monthlyTargetHours(18, 30)).toBeCloseTo((18 * 30) / 7, 10);
    expect(monthlyTargetHours(18, 28)).toBe(72);
  });

  it("applies it to the total and to each area", () => {
    const board = monthly([], "2026-09-20");
    expect(board.daysInMonth).toBe(31);
    expect(board.totalTargetHours).toBeCloseTo((18 * 31) / 7, 10);
    expect(board.areas.map((a) => a.targetHours)).toEqual([
      (8 * 31) / 7,
      (3 * 31) / 7,
      (7 * 31) / 7,
    ]);
  });

  it("uses February's own length", () => {
    const feb = buildMonthlyScoreboard({
      entries: [],
      targets: DEFAULT_WEEKLY_TARGET_HOURS,
      range: periodRange("month", localDay("2026-02-10")),
      today: localDay("2026-03-05"),
    });
    expect(feb.daysInMonth).toBe(28);
    expect(feb.totalTargetHours).toBe(72);
  });
});

describe("monthly aggregation", () => {
  it("totals the month and reports the signed difference", () => {
    const board = monthly(
      [
        hours("2026-08-03", "ai_infra", 20),
        hours("2026-08-12", "open_source", 10),
        hours("2026-08-20", "sat_research", 15),
        hours("2026-07-30", "ai_infra", 100), // previous month — excluded
        hours("2026-09-02", "ai_infra", 100), // next month — excluded
      ],
      "2026-09-20"
    );

    expect(board.totalActualHours).toBe(45);
    expect(board.diffHours).toBeCloseTo(45 - (18 * 31) / 7, 6);
    expect(board.pct).toBe(Math.round((45 / ((18 * 31) / 7)) * 100));
    expect(board.areas.map((a) => a.actualHours)).toEqual([20, 10, 15]);
  });

  it("is Missed only after the month has ended", () => {
    const light = [hours("2026-08-03", "ai_infra", 5)];
    expect(monthly(light, "2026-09-01").volumeStatus).toBe("missed");
    expect(monthly(light, "2026-08-31").volumeStatus).not.toBe("missed");
  });

  it("grades an unfinished month against expected progress to date", () => {
    // September 2026, 30 days, as of the 12th: 12/30 of a 77.14h target ≈ 30.9h.
    const target = (18 * 30) / 7;
    const expected = (target * 12) / 30;

    const ahead = monthly([hours("2026-09-02", "ai_infra", 40)], "2026-09-12", "2026-09-12");
    expect(ahead.expectedHours).toBeCloseTo(expected, 6);
    expect(ahead.volumeStatus).toBe("on_pace");

    const behind = monthly([hours("2026-09-02", "ai_infra", 5)], "2026-09-12", "2026-09-12");
    expect(behind.volumeStatus).toBe("behind_pace");
    expect(behind.ended).toBe(false);
  });
});

describe("completed weeks", () => {
  it("assigns each Mon–Sun week to the month its Monday falls in", () => {
    const august = weeksOfMonth(periodRange("month", localDay("2026-08-15"))).map((w) => [
      w.start.getDate(),
      w.end.getMonth() + 1,
    ]);
    // Aug 3, 10, 17, 24, 31 — the Jul 27 week belongs to July, and the Aug 31
    // week (which ends Sep 6) belongs to August, counted exactly once.
    expect(august.map(([d]) => d)).toEqual([3, 10, 17, 24, 31]);
    expect(august[4][1]).toBe(9);

    const september = weeksOfMonth(periodRange("month", localDay("2026-09-12"))).map((w) =>
      w.start.getDate()
    );
    expect(september).toEqual([7, 14, 21, 28]);
  });

  it("counts only weeks that have finished", () => {
    const entries = [...fullWeek("2026-09-07"), ...fullWeek("2026-09-14")];

    // Saturday the 12th: the week containing it has not ended.
    expect(monthly(entries, "2026-09-12", "2026-09-12").completedWeekCount).toBe(0);
    // Sunday the 13th is the final day — still not over.
    expect(monthly(entries, "2026-09-13", "2026-09-13").completedWeekCount).toBe(0);
    // Monday the 14th: the first week is done.
    expect(monthly(entries, "2026-09-14", "2026-09-14").completedWeekCount).toBe(1);
    expect(monthly(entries, "2026-09-21", "2026-09-21").completedWeekCount).toBe(2);
  });

  it("scores each completed week for volume and for balance separately", () => {
    const board = monthly(
      [
        ...fullWeek("2026-08-03"), // 18h, all three met
        hours("2026-08-10", "ai_infra", 18), // 18h, but only one area met
        hours("2026-08-17", "ai_infra", 4), // 4h, nothing met
      ],
      "2026-09-20"
    );

    expect(board.completedWeekCount).toBe(5);
    expect(board.weeksMetTotalGoal).toBe(2);
    expect(board.weeksMetAllAreas).toBe(1);

    const [w1, w2, w3] = board.completedWeeks;
    expect([w1.totalHours, w1.metTotal, w1.metAllAreas]).toEqual([18, true, true]);
    expect([w2.totalHours, w2.metTotal, w2.metAllAreas]).toEqual([18, true, false]);
    expect([w3.totalHours, w3.metTotal, w3.metAllAreas]).toEqual([4, false, false]);
    expect(w1.byArea).toEqual({ ai_infra: 8, open_source: 3, sat_research: 7 });
  });

  it("averages hours over completed weeks only, and is null when there are none", () => {
    const board = monthly(
      [...fullWeek("2026-08-03"), hours("2026-08-10", "ai_infra", 10)],
      "2026-09-20"
    );
    // 28h across 5 completed weeks (three of them empty).
    expect(board.avgHoursPerCompletedWeek).toBeCloseTo(28 / 5, 10);

    const running = monthly(fullWeek("2026-09-07"), "2026-09-12", "2026-09-12");
    expect(running.completedWeekCount).toBe(0);
    expect(running.avgHoursPerCompletedWeek).toBeNull();
  });

  it("uses the edited weekly targets for the hit rate", () => {
    const custom = resolveTargets([{ focusArea: "sat_research", weeklyHours: 2 }]);
    const entries = [
      hours("2026-08-03", "ai_infra", 8),
      hours("2026-08-03", "open_source", 3),
      hours("2026-08-03", "sat_research", 2),
    ];
    const board = monthly(entries, "2026-09-20", "2026-08-15", custom);
    expect(board.completedWeeks[0].metAllAreas).toBe(true);
    expect(board.completedWeeks[0].metTotal).toBe(true); // 13h against a 13h target
  });
});

describe("previous month comparison", () => {
  it("reports the change in total and per area", () => {
    const board = monthly(
      [
        hours("2026-07-06", "ai_infra", 10),
        hours("2026-07-06", "open_source", 5),
        hours("2026-08-03", "ai_infra", 14),
        hours("2026-08-03", "sat_research", 6),
      ],
      "2026-09-20"
    );

    expect(board.previous.totalActualHours).toBe(15);
    expect(board.previous.diffHours).toBe(5); // 20 this month vs 15 last
    expect(board.previous.pct).toBe(33);
    expect(board.previous.areas).toEqual([
      { area: "ai_infra", actualHours: 10, diffHours: 4 },
      { area: "open_source", actualHours: 5, diffHours: -5 },
      { area: "sat_research", actualHours: 0, diffHours: 6 },
    ]);
  });

  it("returns a null percentage rather than infinity when last month was empty", () => {
    const board = monthly([hours("2026-08-03", "ai_infra", 9)], "2026-09-20");
    expect(board.previous.totalActualHours).toBe(0);
    expect(board.previous.pct).toBeNull();
    expect(board.previous.diffHours).toBe(9);
  });
});
