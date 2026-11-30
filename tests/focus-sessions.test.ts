import { describe, expect, it } from "vitest";
import {
  collectFocusSessions,
  minutesInWindow,
  unclassifiedMinutesInWindow,
} from "@/lib/focus";
import { appEntry, entry } from "./helpers";

const WEEK_START = "2026-09-07"; // Monday
const WEEK_END = "2026-09-13"; // Sunday

function windowOf(entries: Parameters<typeof collectFocusSessions>[0]) {
  return minutesInWindow(collectFocusSessions(entries), WEEK_START, WEEK_END);
}

describe("which sessions count", () => {
  it("counts only sessions explicitly assigned a focus area", () => {
    const { byArea, total } = windowOf([
      entry({ date: "2026-09-08", minutes: 120, focusArea: "ai_infra" }),
      entry({ date: "2026-09-09", minutes: 90, focusArea: null, pillar: "FUNDAMENTALS" }),
      entry({ date: "2026-09-09", minutes: 200, focusArea: null, pillar: "EXPERIENCE" }),
    ]);

    // The two unclassified sessions are real work on real pillars — they just
    // belong to no goal. 290 minutes of them must not leak into any area.
    expect(byArea).toEqual({ ai_infra: 120, open_source: 0, sat_research: 0 });
    expect(total).toBe(120);
  });

  it("never infers a focus area from the pillar", () => {
    const { total } = windowOf([
      entry({ date: "2026-09-08", minutes: 240, pillar: "FUNDAMENTALS" }),
      entry({ date: "2026-09-09", minutes: 240, pillar: "EXPERIENCE" }),
    ]);
    expect(total).toBe(0);
  });

  it("excludes application-derived entries, which are pipeline events not worked time", () => {
    const { byArea, total } = windowOf([
      appEntry({ date: "2026-09-08" }),
      appEntry({ date: "2026-09-09" }),
      entry({ date: "2026-09-09", minutes: 60, focusArea: "open_source" }),
    ]);
    expect(total).toBe(60);
    expect(byArea.open_source).toBe(60);
  });

  it("drops a synthetic entry even if it somehow carries a focus area", () => {
    const synthetic = { ...appEntry({ date: "2026-09-08", minutes: 300 }), focusArea: "ai_infra" as const };
    expect(windowOf([synthetic]).total).toBe(0);
  });

  it("counts a session once when the same id reaches it through two lists", () => {
    const session = entry({ date: "2026-09-08", minutes: 180, focusArea: "sat_research" });
    // The ledger routinely merges day + week + synthetic activity lists; the
    // same session arriving twice is one session, not two.
    const merged = [session, { ...session }, session];

    expect(collectFocusSessions(merged)).toHaveLength(1);
    expect(windowOf(merged).total).toBe(180);
  });

  it("does not merge two genuinely different sessions on the same day and area", () => {
    const { total } = windowOf([
      entry({ id: "a", date: "2026-09-08", minutes: 60, focusArea: "ai_infra" }),
      entry({ id: "b", date: "2026-09-08", minutes: 45, focusArea: "ai_infra" }),
    ]);
    expect(total).toBe(105);
  });

  it("ignores sessions with nothing on the clock", () => {
    const { total } = windowOf([
      entry({ date: "2026-09-08", minutes: 0, focusArea: "ai_infra" }),
      entry({ date: "2026-09-08", minutes: -30, focusArea: "ai_infra" }),
      entry({ date: "2026-09-08", minutes: Number.NaN, focusArea: "ai_infra" }),
      entry({ date: "2026-09-08", minutes: 25, focusArea: "ai_infra" }),
    ]);
    expect(total).toBe(25);
  });

  it("clips to the window at both ends, inclusively", () => {
    const { total } = windowOf([
      entry({ date: "2026-09-06", minutes: 60, focusArea: "ai_infra" }), // Sunday before
      entry({ date: "2026-09-07", minutes: 60, focusArea: "ai_infra" }), // Monday
      entry({ date: "2026-09-13", minutes: 60, focusArea: "ai_infra" }), // Sunday
      entry({ date: "2026-09-14", minutes: 60, focusArea: "ai_infra" }), // next Monday
    ]);
    expect(total).toBe(120);
  });
});

describe("unclassified time", () => {
  it("reports untagged worked time in the window and nothing else", () => {
    const entries = [
      entry({ date: "2026-09-08", minutes: 90 }),
      entry({ date: "2026-09-09", minutes: 30 }),
      entry({ date: "2026-09-09", minutes: 60, focusArea: "ai_infra" }),
      appEntry({ date: "2026-09-09" }),
      entry({ date: "2026-09-20", minutes: 500 }), // outside the window
    ];
    expect(unclassifiedMinutesInWindow(entries, WEEK_START, WEEK_END)).toBe(120);
  });

  it("counts a repeated unclassified session once", () => {
    const session = entry({ date: "2026-09-08", minutes: 90 });
    expect(unclassifiedMinutesInWindow([session, session], WEEK_START, WEEK_END)).toBe(90);
  });
});
