import { differenceInCalendarDays } from "date-fns";
import { dateKey, toLocalDate } from "@/lib/dateUtils";
import { ContactDTO, TouchDirection, TouchDTO } from "@/lib/types";

// Everything the Networking page says about where a relationship stands is
// derived here from the touch log. Nothing in this file is ever stored.

// With no hand-set date, an unanswered message is due a follow-up this many
// days after it was sent.
export const FOLLOW_UP_AFTER_DAYS = 7;

// Order for two touches on the same day with the same createdAt, which happens
// when a whole exchange is imported at once and its real order was not kept.
// RECEIVED goes last, so an ambiguous exchange reads as "your move": wrongly
// showing a reply you already answered costs a glance, while wrongly hiding one
// means it is never answered.
const DIRECTION_RANK: Record<TouchDirection, number> = { SENT: 0, MET: 1, RECEIVED: 2 };

/**
 * Chronological order: calendar day, then createdAt, then direction
 * (SENT, MET, RECEIVED), then id so the result never depends on input order.
 */
export function compareTouches(a: TouchDTO, b: TouchDTO): number {
  const dayA = a.date.slice(0, 10);
  const dayB = b.date.slice(0, 10);
  if (dayA !== dayB) return dayA < dayB ? -1 : 1;
  const created = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  if (created !== 0) return created;
  const rank = DIRECTION_RANK[a.direction] - DIRECTION_RANK[b.direction];
  if (rank !== 0) return rank;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Oldest first. Returns a new array. */
export function sortTouches(touches: TouchDTO[]): TouchDTO[] {
  return [...touches].sort(compareTouches);
}

export function lastTouch(touches: TouchDTO[]): TouchDTO | null {
  return sortTouches(touches).at(-1) ?? null;
}

/**
 * Any RECEIVED touch counts, including an accepted invite. So does MET: you
 * have spoken with them, even if they never wrote back.
 */
export function hasReplied(touches: TouchDTO[]): boolean {
  return touches.some((t) => t.direction !== "SENT");
}

export type Move = "YOURS" | "THEIRS";

/**
 * Only an unanswered SENT leaves you waiting. After a RECEIVED or a MET (the
 * thank-you is yours to send), or with nothing logged yet, it is your move.
 */
export function whoseMove(touches: TouchDTO[]): Move {
  return lastTouch(touches)?.direction === "SENT" ? "THEIRS" : "YOURS";
}

/**
 * A hand-set followUpOn decides on its own, in both directions: due from that
 * day on, and not before it however old the last message is. Without one, an
 * unanswered SENT is due after FOLLOW_UP_AFTER_DAYS. `today` is the user's
 * local day.
 */
export function isFollowUpDue(
  contact: Pick<ContactDTO, "followUpOn" | "touches">,
  today: Date
): boolean {
  if (contact.followUpOn) return contact.followUpOn.slice(0, 10) <= dateKey(today);
  const last = lastTouch(contact.touches);
  if (last?.direction !== "SENT") return false;
  return differenceInCalendarDays(today, toLocalDate(last.date)) >= FOLLOW_UP_AFTER_DAYS;
}

export interface ContactStanding {
  replied: boolean;
  move: Move;
  followUpDue: boolean;
  last: TouchDTO | null;
}

export function contactStanding(
  contact: Pick<ContactDTO, "followUpOn" | "touches">,
  today: Date
): ContactStanding {
  return {
    replied: hasReplied(contact.touches),
    move: whoseMove(contact.touches),
    followUpDue: isFollowUpDue(contact, today),
    last: lastTouch(contact.touches),
  };
}

export type ContactFilter = "ALL" | "YOUR_MOVE" | "FOLLOW_UP_DUE" | "WAITING";

export const CONTACT_FILTERS: { value: ContactFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "YOUR_MOVE", label: "Your move" },
  { value: "FOLLOW_UP_DUE", label: "Follow-up due" },
  { value: "WAITING", label: "Waiting" },
];

/** A contact can match both Waiting and Follow-up due: the two overlap by design. */
export function matchesFilter(
  standing: Pick<ContactStanding, "move" | "followUpDue">,
  filter: ContactFilter
): boolean {
  switch (filter) {
    case "ALL":
      return true;
    case "YOUR_MOVE":
      return standing.move === "YOURS";
    case "FOLLOW_UP_DUE":
      return standing.followUpDue;
    case "WAITING":
      return standing.move === "THEIRS";
  }
}
