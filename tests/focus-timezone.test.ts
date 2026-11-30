import { describe, expect, it } from "vitest";
import { buildWeeklyScoreboard, elapsedDaysIn, periodRange } from "@/lib/focus";
import { dateKey } from "@/lib/dateUtils";
import { DEFAULT_WEEKLY_TARGET_HOURS } from "@/lib/types";
import { hours, localDay } from "./helpers";

/**
 * Week and month boundaries are defined in the user's *local* timezone, while
 * sessions are stored as UTC-midnight timestamps. That combination is where
 * off-by-one-day bugs live, so these run somewhere other than UTC (the suite is
 * pinned to America/Los_Angeles in vitest.config.mts) and, where Node allows it,
 * across several zones on both sides of the meridian.
 */

/** Node honours a runtime TZ change on most platforms; skip where it does not. */
function canSwitchTimezone(): boolean {
  const before = process.env.TZ;
  try {
    process.env.TZ = "Pacific/Kiritimati"; // UTC+14
    const east = new Date(Date.UTC(2026, 8, 13, 12)).getDate();
    process.env.TZ = "Pacific/Midway"; // UTC-11
    const west = new Date(Date.UTC(2026, 8, 13, 12)).getDate();
    return east !== west;
  } finally {
    process.env.TZ = before;
  }
}

function withTimezone(tz: string, fn: () => void) {
  const before = process.env.TZ;
  process.env.TZ = tz;
  try {
    fn();
  } finally {
    process.env.TZ = before;
  }
}

const ZONES = [
  "UTC",
  "America/Los_Angeles", // UTC-7/-8
  "America/Sao_Paulo", // UTC-3
  "Europe/Berlin", // UTC+1/+2
  "Asia/Kolkata", // UTC+5:30, a half-hour offset
  "Pacific/Kiritimati", // UTC+14
  "Pacific/Midway", // UTC-11
];

describe("local timezone boundaries", () => {
  it("is not running under UTC, so the local/UTC distinction is observable", () => {
    expect(process.env.TZ).toBe("America/Los_Angeles");
    expect(new Date(Date.UTC(2026, 8, 14, 3)).getDate()).toBe(13);
  });

  it("keys a local calendar day as itself, never as the UTC day either side", () => {
    // 2026-09-14 00:00 local is 07:00 UTC in LA and 2026-09-13 10:00 UTC in
    // Kiritimati; the key has to stay the local day in both.
    expect(dateKey(localDay("2026-09-14"))).toBe("2026-09-14");
    expect(dateKey(new Date(2026, 8, 14, 23, 59, 59))).toBe("2026-09-14");
    expect(dateKey(new Date(2026, 8, 14, 0, 0, 0))).toBe("2026-09-14");
  });

  it("puts a session stored at UTC midnight on that calendar day's week", () => {
    // A Sunday session — the last day of its week. If the ISO string were
    // parsed into local time it would slide into the previous Saturday for
    // eastern zones and out of the week entirely for the following Monday.
    const board = buildWeeklyScoreboard({
      entries: [hours("2026-09-13", "ai_infra", 5)],
      targets: DEFAULT_WEEKLY_TARGET_HOURS,
      range: periodRange("week", localDay("2026-09-09")),
      today: localDay("2026-09-20"),
    });
    expect(board.range.startKey).toBe("2026-09-07");
    expect(board.range.endKey).toBe("2026-09-13");
    expect(board.totalActualHours).toBe(5);
  });

  it.skipIf(!canSwitchTimezone())(
    "produces identical week bounds and totals in every timezone",
    () => {
      const results = ZONES.map((tz) => {
        let snapshot: Record<string, unknown> = {};
        withTimezone(tz, () => {
          const range = periodRange("week", localDay("2026-09-09"));
          const board = buildWeeklyScoreboard({
            entries: [
              hours("2026-09-06", "ai_infra", 3), // Sunday before — out
              hours("2026-09-07", "ai_infra", 4), // Monday — in
              hours("2026-09-13", "sat_research", 6), // Sunday — in
              hours("2026-09-14", "sat_research", 9), // next Monday — out
            ],
            targets: DEFAULT_WEEKLY_TARGET_HOURS,
            range,
            today: localDay("2026-09-11"),
          });
          snapshot = {
            startKey: range.startKey,
            endKey: range.endKey,
            days: range.days.length,
            total: board.totalActualHours,
            elapsed: board.elapsedDays,
            status: board.volumeStatus,
          };
        });
        return snapshot;
      });

      expect(results[0]).toEqual({
        startKey: "2026-09-07",
        endKey: "2026-09-13",
        days: 7,
        total: 10,
        elapsed: 5,
        status: "behind_pace",
      });
      for (const result of results) expect(result).toEqual(results[0]);
    }
  );

  it.skipIf(!canSwitchTimezone())("keeps month bounds local in every timezone", () => {
    for (const tz of ZONES) {
      withTimezone(tz, () => {
        const range = periodRange("month", localDay("2026-08-15"));
        expect([range.startKey, range.endKey]).toEqual(["2026-08-01", "2026-08-31"]);
        expect(range.days).toHaveLength(31);
      });
    }
  });

  it("survives a DST transition without losing or doubling a day", () => {
    // US DST ends on 2026-11-01, inside the Oct 26 – Nov 1 week. The week is
    // still seven calendar days, and the day keys stay contiguous.
    const range = periodRange("week", localDay("2026-10-28"));
    expect([range.startKey, range.endKey]).toEqual(["2026-10-26", "2026-11-01"]);
    expect(range.days.map(dateKey)).toEqual([
      "2026-10-26",
      "2026-10-27",
      "2026-10-28",
      "2026-10-29",
      "2026-10-30",
      "2026-10-31",
      "2026-11-01",
    ]);
    expect(elapsedDaysIn(range, localDay("2026-11-01"))).toBe(7);

    // March's spring-forward week, same check from the other direction.
    const march = periodRange("week", localDay("2026-03-09"));
    expect(march.days.map(dateKey)).toEqual([
      "2026-03-09",
      "2026-03-10",
      "2026-03-11",
      "2026-03-12",
      "2026-03-13",
      "2026-03-14",
      "2026-03-15",
    ]);
  });
});
