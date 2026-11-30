import { describe, expect, it } from "vitest";
import { buildWeeklyScoreboard, periodRange, resolveTargets } from "@/lib/focus";
import { DEFAULT_WEEKLY_TARGET_HOURS, FocusTargets, LogEntryDTO } from "@/lib/types";
import { entry, hours, localDay } from "./helpers";

// Mon 2026-09-07 → Sun 2026-09-13. 2026-09-12 is the Saturday, i.e. day 6 of 7.
const MONDAY = "2026-09-07";
const SATURDAY = "2026-09-12";

function weekly(
  entries: LogEntryDTO[],
  today: string,
  targets: FocusTargets = DEFAULT_WEEKLY_TARGET_HOURS,
  anchor = MONDAY
) {
  return buildWeeklyScoreboard({
    entries,
    targets,
    range: periodRange("week", localDay(anchor)),
    today: localDay(today),
  });
}

describe("week boundaries", () => {
  it("runs Monday through Sunday whichever day it is anchored on", () => {
    for (const day of ["2026-09-07", "2026-09-10", "2026-09-13"]) {
      const range = periodRange("week", localDay(day));
      expect([range.startKey, range.endKey]).toEqual(["2026-09-07", "2026-09-13"]);
      expect(range.days).toHaveLength(7);
    }
    // Sunday the 6th belongs to the *previous* week, not this one.
    expect(periodRange("week", localDay("2026-09-06")).startKey).toBe("2026-08-31");
  });

  it("keeps Sunday's work in the week that is ending", () => {
    const board = weekly(
      [
        hours("2026-09-13", "ai_infra", 4), // Sunday — in
        hours("2026-09-14", "ai_infra", 4), // next Monday — out
      ],
      "2026-09-20"
    );
    expect(board.areas[0].actualHours).toBe(4);
  });
});

describe("weekly aggregation", () => {
  it("sums each area independently and totals them", () => {
    const board = weekly(
      [
        hours("2026-09-07", "ai_infra", 3),
        hours("2026-09-08", "ai_infra", 2.5),
        hours("2026-09-09", "open_source", 1),
        hours("2026-09-10", "sat_research", 4),
        entry({ date: "2026-09-10", minutes: 300 }), // unclassified, ignored
      ],
      "2026-09-20"
    );

    expect(board.areas.map((a) => [a.area, a.actualHours])).toEqual([
      ["ai_infra", 5.5],
      ["open_source", 1],
      ["sat_research", 4],
    ]);
    expect(board.totalActualHours).toBe(10.5);
    expect(board.totalTargetHours).toBe(18);
    expect(board.unclassifiedMinutes).toBe(300);
  });

  it("reports the exact hours missing, per area and overall", () => {
    const board = weekly(
      [hours("2026-09-07", "ai_infra", 6), hours("2026-09-08", "open_source", 3)],
      "2026-09-20"
    );

    const [ai, os, sat] = board.areas;
    expect([ai.remainingHours, ai.overHours, ai.pct]).toEqual([2, 0, 75]);
    expect([os.remainingHours, os.overHours, os.pct]).toEqual([0, 0, 100]);
    expect([sat.remainingHours, sat.overHours, sat.pct]).toEqual([7, 0, 0]);

    expect(board.totalActualHours).toBe(9);
    expect(board.remainingHours).toBe(9);
    expect(board.overHours).toBe(0);
    expect(board.pct).toBe(50);
  });

  it("reports hours over target once the goal is passed", () => {
    const board = weekly(
      [
        hours("2026-09-07", "ai_infra", 10),
        hours("2026-09-08", "open_source", 4),
        hours("2026-09-09", "sat_research", 8),
      ],
      "2026-09-20"
    );
    expect(board.totalActualHours).toBe(22);
    expect(board.overHours).toBe(4);
    expect(board.remainingHours).toBe(0);
    expect(board.pct).toBe(122);
    expect(board.areas[0].overHours).toBe(2);
  });
});

describe("volume status", () => {
  it("is Goal met at exactly the target", () => {
    const board = weekly(
      [
        hours("2026-09-07", "ai_infra", 8),
        hours("2026-09-08", "open_source", 3),
        hours("2026-09-09", "sat_research", 7),
      ],
      "2026-09-20"
    );
    expect(board.volumeStatus).toBe("goal_met");
    expect(board.balanced).toBe(true);
  });

  it("is Missed only once the week has actually ended", () => {
    const light = [hours("2026-09-07", "ai_infra", 2)];
    expect(weekly(light, "2026-09-14").volumeStatus).toBe("missed"); // Monday after
    expect(weekly(light, "2026-09-13").volumeStatus).not.toBe("missed"); // final Sunday
    expect(weekly(light, SATURDAY).volumeStatus).not.toBe("missed");
  });

  it("grades an unfinished week against the pace line", () => {
    // By Saturday, 6 of 7 days are gone: the 18h target expects 15.43h.
    const ahead = weekly(
      [
        hours("2026-09-07", "ai_infra", 8),
        hours("2026-09-08", "open_source", 3),
        hours("2026-09-09", "sat_research", 5),
      ],
      SATURDAY
    );
    expect(ahead.totalActualHours).toBe(16);
    expect(ahead.volumeStatus).toBe("on_pace");
    expect(ahead.expectedHours).toBeCloseTo((18 * 6) / 7, 6);

    const behind = weekly([hours("2026-09-07", "ai_infra", 10)], SATURDAY);
    expect(behind.volumeStatus).toBe("behind_pace");
  });

  it("can already be Goal met mid-week", () => {
    const board = weekly(
      [
        hours("2026-09-07", "ai_infra", 9),
        hours("2026-09-08", "open_source", 4),
        hours("2026-09-08", "sat_research", 8),
      ],
      "2026-09-09"
    );
    expect(board.volumeStatus).toBe("goal_met");
    expect(board.ended).toBe(false);
  });

  it("calls a week that has not begun Not started", () => {
    const board = weekly([], "2026-09-01", DEFAULT_WEEKLY_TARGET_HOURS, "2026-09-07");
    expect(board.elapsedDays).toBe(0);
    expect(board.volumeStatus).toBe("not_started");
  });

  it("counts elapsed days from Monday, today included", () => {
    expect(weekly([], "2026-09-07").elapsedDays).toBe(1);
    expect(weekly([], SATURDAY).elapsedDays).toBe(6);
    expect(weekly([], "2026-09-13").elapsedDays).toBe(7);
    expect(weekly([], "2026-10-01").elapsedDays).toBe(7);
  });
});

describe("balance status", () => {
  it("is balanced only when all three area goals are met", () => {
    const board = weekly(
      [
        hours("2026-09-07", "ai_infra", 8),
        hours("2026-09-08", "open_source", 3),
        hours("2026-09-09", "sat_research", 7),
      ],
      "2026-09-20"
    );
    expect(board.balanced).toBe(true);
    expect(board.shortfalls).toEqual([]);
    expect(board.volumeMetButUnbalanced).toBe(false);
  });

  it("separates volume from balance: 18h logged, one area missed", () => {
    // 18 hours exactly, but research is starved and AI Infra is overloaded.
    const board = weekly(
      [
        hours("2026-09-07", "ai_infra", 12),
        hours("2026-09-08", "open_source", 4),
        hours("2026-09-09", "sat_research", 2),
      ],
      "2026-09-20"
    );

    expect(board.totalActualHours).toBe(18);
    expect(board.volumeStatus).toBe("goal_met");
    expect(board.balanced).toBe(false);
    expect(board.volumeMetButUnbalanced).toBe(true);
    expect(board.shortfalls).toEqual([{ area: "sat_research", missingHours: 5 }]);
    // And the miss is graded as a miss, not softened by the total.
    expect(board.areas[2].status).toBe("missed");
  });

  it("orders shortfalls by the size of the gap", () => {
    const board = weekly(
      [hours("2026-09-07", "ai_infra", 7), hours("2026-09-08", "open_source", 1)],
      "2026-09-20"
    );
    expect(board.shortfalls).toEqual([
      { area: "sat_research", missingHours: 7 },
      { area: "open_source", missingHours: 2 },
      { area: "ai_infra", missingHours: 1 },
    ]);
  });

  it("does not fail an area mid-week that is merely behind", () => {
    const board = weekly([hours("2026-09-07", "open_source", 2)], SATURDAY);
    expect(board.areas[1].status).toBe("behind_pace");
    expect(board.balanced).toBe(false);
  });
});

describe("editable targets", () => {
  it("grades against stored overrides rather than the defaults", () => {
    const custom = resolveTargets([
      { focusArea: "ai_infra", weeklyHours: 4 },
      { focusArea: "sat_research", weeklyHours: 10 },
    ]);
    expect(custom).toEqual({ ai_infra: 4, open_source: 3, sat_research: 10 });

    const board = weekly(
      [
        hours("2026-09-07", "ai_infra", 4),
        hours("2026-09-08", "open_source", 3),
        hours("2026-09-09", "sat_research", 10),
      ],
      "2026-09-20",
      custom
    );
    expect(board.totalTargetHours).toBe(17);
    expect(board.volumeStatus).toBe("goal_met");
    expect(board.balanced).toBe(true);
  });

  it("falls back to 8 / 3 / 7 for anything unset or invalid", () => {
    expect(resolveTargets([])).toEqual({ ai_infra: 8, open_source: 3, sat_research: 7 });
    expect(
      resolveTargets([
        { focusArea: "ai_infra", weeklyHours: -5 },
        { focusArea: "open_source", weeklyHours: Number.NaN },
      ])
    ).toEqual({ ai_infra: 8, open_source: 3, sat_research: 7 });
  });

  it("treats a zeroed target as a disabled goal, not an impossible one", () => {
    const custom = resolveTargets([{ focusArea: "open_source", weeklyHours: 0 }]);
    const board = weekly([], "2026-09-20", custom);
    expect(board.areas[1].status).toBe("goal_met");
    expect(board.areas[1].pct).toBe(100);
    expect(board.balanced).toBe(false); // the other two are still missed
  });
});
