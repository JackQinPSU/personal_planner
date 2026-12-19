import { describe, expect, it } from "vitest";
import {
  contactStanding,
  hasReplied,
  isFollowUpDue,
  lastTouch,
  matchesFilter,
  sortTouches,
  whoseMove,
} from "@/lib/contacts";
import { TouchDirection, TouchDTO } from "@/lib/types";
import { localDay } from "./helpers";

function touch(
  date: string,
  direction: TouchDirection,
  createdAt = `${date}T12:00:00.000Z`,
  id = `${date}-${direction}`
): TouchDTO {
  return {
    id,
    contactId: "c1",
    date: `${date}T00:00:00.000Z`,
    direction,
    channel: "LINKEDIN",
    note: null,
    createdAt,
  };
}

const contact = (touches: TouchDTO[], followUpOn: string | null = null) => ({
  touches,
  followUpOn: followUpOn && `${followUpOn}T00:00:00.000Z`,
});

describe("touch order", () => {
  it("goes by calendar day before createdAt, so a backfilled touch lands on its day", () => {
    const backfilled = touch("2026-12-01", "SENT", "2026-12-18T09:00:00.000Z");
    const reply = touch("2026-12-05", "RECEIVED", "2026-12-05T09:00:00.000Z");
    expect(sortTouches([reply, backfilled])).toEqual([backfilled, reply]);
    expect(whoseMove([reply, backfilled])).toBe("YOURS");
  });

  it("breaks same-day ties with createdAt", () => {
    const sent = touch("2026-12-10", "SENT", "2026-12-10T09:00:00.000Z", "a");
    const received = touch("2026-12-10", "RECEIVED", "2026-12-10T09:00:01.000Z", "b");
    const answer = touch("2026-12-10", "SENT", "2026-12-10T09:00:02.000Z", "c");
    expect(whoseMove([received, sent])).toBe("YOURS");
    expect(whoseMove([answer, received, sent])).toBe("THEIRS");
  });

  it("puts RECEIVED last when createdAt ties too, whatever the input order or ids", () => {
    const at = "2026-12-17T18:09:25.000Z";
    const sent = touch("2026-12-17", "SENT", at, "z");
    const met = touch("2026-12-17", "MET", at, "m");
    const received = touch("2026-12-17", "RECEIVED", at, "a");
    expect(sortTouches([received, sent, met])).toEqual([sent, met, received]);
    expect(sortTouches([met, received, sent])).toEqual([sent, met, received]);
  });

  it("falls back to id for identical directions", () => {
    const at = "2026-12-17T18:09:25.000Z";
    const a = touch("2026-12-17", "SENT", at, "a");
    const b = touch("2026-12-17", "SENT", at, "b");
    expect(lastTouch([b, a])).toBe(b);
    expect(lastTouch([a, b])).toBe(b);
  });

  it("does not reorder the array it is given", () => {
    const input = [touch("2026-12-05", "SENT"), touch("2026-12-01", "SENT")];
    const copy = [...input];
    sortTouches(input);
    expect(input).toEqual(copy);
  });
});

describe("replied and whose move", () => {
  it("has replied if any touch came from them, not just the last", () => {
    expect(hasReplied([touch("2026-12-01", "RECEIVED"), touch("2026-12-02", "SENT")])).toBe(true);
    expect(hasReplied([touch("2026-12-01", "MET")])).toBe(true);
    expect(hasReplied([touch("2026-12-01", "SENT")])).toBe(false);
    expect(hasReplied([])).toBe(false);
  });

  it("is their move only after a SENT", () => {
    expect(whoseMove([touch("2026-12-01", "SENT")])).toBe("THEIRS");
    expect(whoseMove([touch("2026-12-01", "RECEIVED")])).toBe("YOURS");
    expect(whoseMove([touch("2026-12-01", "MET")])).toBe("YOURS");
    expect(whoseMove([])).toBe("YOURS");
  });
});

describe("follow-up due", () => {
  const sent = [touch("2026-12-11", "SENT")];

  it("starts exactly 7 calendar days after an unanswered SENT", () => {
    expect(isFollowUpDue(contact(sent), localDay("2026-12-17"))).toBe(false);
    expect(isFollowUpDue(contact(sent), new Date(2026, 11, 17, 23, 59))).toBe(false);
    expect(isFollowUpDue(contact(sent), localDay("2026-12-18"))).toBe(true);
    expect(isFollowUpDue(contact(sent), new Date(2026, 11, 18, 23, 59))).toBe(true);
  });

  it("counts calendar days across the spring clock change", () => {
    // Clocks go forward on 2026-03-08, so these 7 days are only 167 hours.
    expect(isFollowUpDue(contact([touch("2026-03-05", "SENT")]), localDay("2026-03-12"))).toBe(true);
  });

  it("is never due on its own when the last touch was not SENT", () => {
    const late = localDay("2027-06-01");
    expect(isFollowUpDue(contact([...sent, touch("2026-12-12", "RECEIVED")]), late)).toBe(false);
    expect(isFollowUpDue(contact([touch("2026-12-12", "MET")]), late)).toBe(false);
    expect(isFollowUpDue(contact([]), late)).toBe(false);
  });

  it("uses followUpOn from that day on, whoever moved last", () => {
    const received = contact([touch("2026-12-12", "RECEIVED")], "2026-12-18");
    expect(isFollowUpDue(received, new Date(2026, 11, 17, 23, 59))).toBe(false);
    expect(isFollowUpDue(received, localDay("2026-12-18"))).toBe(true);
    expect(isFollowUpDue(received, localDay("2026-12-19"))).toBe(true);
  });

  it("lets a future followUpOn hold back the 7-day rule", () => {
    expect(isFollowUpDue(contact(sent, "2027-01-10"), localDay("2026-12-30"))).toBe(false);
  });
});

describe("filters", () => {
  it("shows an overdue SENT under both Waiting and Follow-up due", () => {
    const s = contactStanding(contact([touch("2026-12-01", "SENT")]), localDay("2026-12-18"));
    expect(matchesFilter(s, "ALL")).toBe(true);
    expect(matchesFilter(s, "WAITING")).toBe(true);
    expect(matchesFilter(s, "FOLLOW_UP_DUE")).toBe(true);
    expect(matchesFilter(s, "YOUR_MOVE")).toBe(false);
  });

  it("shows an unanswered reply under Your move only", () => {
    const s = contactStanding(contact([touch("2026-12-01", "RECEIVED")]), localDay("2026-12-18"));
    expect(matchesFilter(s, "YOUR_MOVE")).toBe(true);
    expect(matchesFilter(s, "WAITING")).toBe(false);
    expect(matchesFilter(s, "FOLLOW_UP_DUE")).toBe(false);
  });
});
