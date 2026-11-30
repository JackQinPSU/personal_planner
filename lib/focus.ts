import {
  DEFAULT_WEEKLY_TARGET_HOURS,
  FOCUS_AREAS,
  FocusArea,
  FocusTargetDTO,
  FocusTargets,
  LogEntryDTO,
} from "@/lib/types";
import { isDerivedEntry } from "@/lib/ledgerStats";
import { dateKey } from "@/lib/dateUtils";
import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  getDaysInMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";

/**
 * The focus-area scoreboard.
 *
 * Everything here answers one of five questions, in this order:
 *   1. Did I hit the weekly total?
 *   2. Did I hit each area individually?
 *   3. If not, by how many hours?
 *   4. What did the time produce?  (manual — see FocusResult)
 *   5. What changes next period?   (manual — see FocusResult / RecapNote)
 *
 * Volume and balance are deliberately separate measurements: 18 logged hours
 * with 12 of them on one area is a met volume goal and a failed balance goal,
 * and the UI has to be able to say both at once.
 */

// A week here is always Monday–Sunday, in the user's local timezone. This is
// independent of the Sunday-based week the ledger's own views use.
export const WEEK_STARTS_ON = 1 as const;

// Hours are carried as minutes internally so that "8h" is an exact integer and
// a run of 20-minute sessions can't drift a goal by a rounding error. Only the
// presentation layer sees fractional hours.
const EPSILON = 1e-9;

export type PeriodKind = "week" | "month";

export interface PeriodRange {
  kind: PeriodKind;
  start: Date;
  end: Date;
  /** Local `yyyy-MM-dd`. All window tests are string comparisons on these. */
  startKey: string;
  endKey: string;
  days: Date[];
  label: string;
}

export function startOfFocusWeek(date: Date): Date {
  return startOfWeek(date, { weekStartsOn: WEEK_STARTS_ON });
}

export function endOfFocusWeek(date: Date): Date {
  return endOfWeek(date, { weekStartsOn: WEEK_STARTS_ON });
}

// Pinned, not `undefined`. These labels are rendered on the server and then
// hydrated in the browser, and the two pick different default locales whenever
// the machine's locale isn't the browser's — which produces a real hydration
// mismatch ("9月7日 – 13日" against "Sep 7 – 13"). The rest of this UI is
// English-only anyway, so the label follows it.
const LABEL_LOCALE = "en-US";

// "Sep 7 – 13, 2026" inside one month, "Aug 31 – Sep 6, 2026" across two.
// The year is appended by hand rather than asked of Intl: requesting `year`
// alongside a suppressed `month` makes locales fall back to a malformed
// pattern (see the same note in lib/dateUtils).
function weekLabel(start: Date, end: Date): string {
  const sameMonth = start.getMonth() === end.getMonth();
  const startLabel = start.toLocaleDateString(LABEL_LOCALE, { month: "short", day: "numeric" });
  const endLabel = end.toLocaleDateString(
    LABEL_LOCALE,
    sameMonth ? { day: "numeric" } : { month: "short", day: "numeric" }
  );
  return `${startLabel} – ${endLabel}, ${end.getFullYear()}`;
}

export function periodRange(kind: PeriodKind, date: Date): PeriodRange {
  const start = kind === "week" ? startOfFocusWeek(date) : startOfMonth(date);
  const end = kind === "week" ? endOfFocusWeek(date) : endOfMonth(date);
  return {
    kind,
    start,
    end,
    startKey: dateKey(start),
    endKey: dateKey(end),
    days: eachDayOfInterval({ start, end }),
    label:
      kind === "week"
        ? weekLabel(start, end)
        : start.toLocaleDateString(LABEL_LOCALE, { month: "long", year: "numeric" }),
  };
}

// Anchor date for the neighbouring period — one day either side of the range
// always lands inside it, whatever the month length.
export function shiftPeriod(range: PeriodRange, delta: -1 | 1): Date {
  return delta === -1 ? addDays(range.start, -1) : addDays(range.end, 1);
}

// ------------------------------------------------------------------ sessions

/** A single piece of worked time that counts toward exactly one focus area. */
export interface FocusSession {
  id: string;
  dayKey: string;
  focusArea: FocusArea;
  minutes: number;
}

/**
 * Reduce raw log entries to the worked time the scoreboard is allowed to count.
 *
 * Four things are dropped, each for its own reason:
 *
 * - **Unclassified sessions** (`focusArea: null`). A Fundamentals session is
 *   not automatically AI Infra work and an Experience session is not
 *   automatically Open Source. Only an explicit assignment counts, which is
 *   also why every pre-existing session stays out until it is backfilled.
 * - **Derived entries** (`app-…`). Applications projected onto the
 *   APPLICATIONS pillar at nominal minutes, not time
 *   anyone sat and worked. Counting them would inflate a goal with build time
 *   that had no active work behind it.
 * - **Non-positive or non-finite durations.** A session still running, or one
 *   saved with nothing on the clock, contributes zero — never a negative.
 * - **Repeated ids.** Callers routinely merge entry lists (day view + week
 *   view + synthetic activity), and two references to one session must not be
 *   counted as two sessions. First occurrence wins.
 */
export function collectFocusSessions(entries: LogEntryDTO[]): FocusSession[] {
  const seen = new Set<string>();
  const sessions: FocusSession[] = [];

  for (const entry of entries) {
    if (!entry.focusArea) continue;
    if (isDerivedEntry(entry)) continue;
    if (seen.has(entry.id)) continue;

    const minutes = entry.durationMinutes;
    if (!Number.isFinite(minutes) || minutes <= 0) continue;

    seen.add(entry.id);
    sessions.push({
      id: entry.id,
      dayKey: entry.date.slice(0, 10),
      focusArea: entry.focusArea,
      minutes,
    });
  }

  return sessions;
}

function emptyByArea(): Record<FocusArea, number> {
  return { ai_infra: 0, open_source: 0, sat_research: 0 };
}

export interface WindowMinutes {
  byArea: Record<FocusArea, number>;
  total: number;
}

/** Minutes per area inside `[startKey, endKey]`, both ends inclusive. */
export function minutesInWindow(
  sessions: FocusSession[],
  startKey: string,
  endKey: string
): WindowMinutes {
  const byArea = emptyByArea();
  let total = 0;
  for (const s of sessions) {
    if (s.dayKey < startKey || s.dayKey > endKey) continue;
    byArea[s.focusArea] += s.minutes;
    total += s.minutes;
  }
  return { byArea, total };
}

/**
 * Minutes of *unclassified* worked time in the window. Not part of any goal —
 * it exists only so the recap can say how much time is sitting unassigned and
 * offer to backfill it.
 */
export function unclassifiedMinutesInWindow(
  entries: LogEntryDTO[],
  startKey: string,
  endKey: string
): number {
  const seen = new Set<string>();
  let total = 0;
  for (const entry of entries) {
    if (entry.focusArea) continue;
    if (isDerivedEntry(entry)) continue;
    if (seen.has(entry.id)) continue;
    const key = entry.date.slice(0, 10);
    if (key < startKey || key > endKey) continue;
    if (!Number.isFinite(entry.durationMinutes) || entry.durationMinutes <= 0) continue;
    seen.add(entry.id);
    total += entry.durationMinutes;
  }
  return total;
}

// ------------------------------------------------------------------- targets

/** Stored overrides layered over the 8 / 3 / 7 defaults. */
export function resolveTargets(rows: FocusTargetDTO[]): FocusTargets {
  const targets = { ...DEFAULT_WEEKLY_TARGET_HOURS };
  for (const row of rows) {
    if (!(row.focusArea in targets)) continue;
    if (!Number.isFinite(row.weeklyHours) || row.weeklyHours < 0) continue;
    targets[row.focusArea] = row.weeklyHours;
  }
  return targets;
}

export function totalWeeklyTarget(targets: FocusTargets): number {
  return FOCUS_AREAS.reduce((sum, area) => sum + targets[area], 0);
}

// Targets are kept as exact (possibly fractional) minutes rather than rounded:
// a monthly target is `weekly × daysInMonth ÷ 7` and is genuinely fractional,
// and rounding it to whole minutes would make the reported difference disagree
// with the target printed beside it. Comparisons use EPSILON instead.
const toMinutes = (hours: number) => hours * 60;
const toHours = (minutes: number) => minutes / 60;

// --------------------------------------------------------------- pace status

/**
 * `missed` is reserved for periods that are actually over. An unfinished week
 * or month is never failed — it is on pace, behind pace, or already won.
 */
export type PaceStatus = "goal_met" | "on_pace" | "behind_pace" | "missed" | "not_started";

export const PACE_LABELS: Record<PaceStatus, string> = {
  goal_met: "Goal met",
  on_pace: "On pace",
  behind_pace: "Behind pace",
  missed: "Missed",
  not_started: "Not started",
};

export interface PaceInput {
  actualMinutes: number;
  targetMinutes: number;
  /** Whole local days of the period already elapsed, including today. */
  elapsedDays: number;
  totalDays: number;
  /** True once the period's last day is in the past. */
  ended: boolean;
}

export function paceStatus({
  actualMinutes,
  targetMinutes,
  elapsedDays,
  totalDays,
  ended,
}: PaceInput): PaceStatus {
  // A zeroed-out target is a disabled goal, not an impossible one.
  if (targetMinutes <= 0) return "goal_met";
  if (actualMinutes + EPSILON >= targetMinutes) return "goal_met";
  if (ended) return "missed";
  if (elapsedDays <= 0) return "not_started";

  const expected = (targetMinutes * elapsedDays) / totalDays;
  return actualMinutes + EPSILON >= expected ? "on_pace" : "behind_pace";
}

/**
 * How much of the period is behind us, in whole local days, today included.
 * Day 1 of a week is `1`, the Sunday is `7`, and anything after the period has
 * ended is the full length. A period entirely in the future is `0`.
 */
export function elapsedDaysIn(range: PeriodRange, today: Date): number {
  const todayKey = dateKey(today);
  if (todayKey < range.startKey) return 0;
  if (todayKey > range.endKey) return range.days.length;
  return range.days.findIndex((d) => dateKey(d) === todayKey) + 1;
}

export function periodHasEnded(range: PeriodRange, today: Date): boolean {
  return dateKey(today) > range.endKey;
}

// ------------------------------------------------------------ area progress

export interface AreaProgress {
  area: FocusArea;
  targetHours: number;
  actualHours: number;
  /** Hours still needed to reach the target; 0 once it is met. */
  remainingHours: number;
  /** Hours logged past the target; 0 until it is met. */
  overHours: number;
  /** Signed actual − target, the single number the monthly table shows. */
  diffHours: number;
  /** Rounded percent of target. Uncapped — 120% is a real answer. */
  pct: number;
  status: PaceStatus;
  met: boolean;
}

function areaProgress(
  area: FocusArea,
  actualMinutes: number,
  targetHours: number,
  elapsedDays: number,
  totalDays: number,
  ended: boolean
): AreaProgress {
  const targetMin = toMinutes(targetHours);
  const status = paceStatus({
    actualMinutes,
    targetMinutes: targetMin,
    elapsedDays,
    totalDays,
    ended,
  });
  const diffMinutes = actualMinutes - targetMin;
  return {
    area,
    targetHours,
    actualHours: toHours(actualMinutes),
    remainingHours: Math.max(0, toHours(-diffMinutes)),
    overHours: Math.max(0, toHours(diffMinutes)),
    diffHours: toHours(diffMinutes),
    pct: targetMin > 0 ? Math.round((actualMinutes / targetMin) * 100) : 100,
    status,
    met: status === "goal_met",
  };
}

// --------------------------------------------------------------- weekly view

export interface Shortfall {
  area: FocusArea;
  missingHours: number;
}

export interface WeeklyScoreboard {
  range: PeriodRange;
  ended: boolean;
  elapsedDays: number;

  totalTargetHours: number;
  totalActualHours: number;
  remainingHours: number;
  overHours: number;
  pct: number;
  /** Hours the pace line sits at today; equals the target once the week ends. */
  expectedHours: number;
  volumeStatus: PaceStatus;

  areas: AreaProgress[];
  /** Areas still under target, heaviest gap first. Empty means balanced. */
  shortfalls: Shortfall[];
  balanced: boolean;
  /**
   * The case the design brief calls out: the 18-hour total is in the bag but an
   * individual area was missed. Volume and balance are separate measurements
   * and this is where they disagree.
   */
  volumeMetButUnbalanced: boolean;

  /** Worked time in the week that is assigned to no area — a backfill prompt. */
  unclassifiedMinutes: number;
  hasAnyData: boolean;
}

export interface WeeklyInput {
  entries: LogEntryDTO[];
  targets: FocusTargets;
  range: PeriodRange;
  today: Date;
}

export function buildWeeklyScoreboard({
  entries,
  targets,
  range,
  today,
}: WeeklyInput): WeeklyScoreboard {
  const sessions = collectFocusSessions(entries);
  const { byArea, total } = minutesInWindow(sessions, range.startKey, range.endKey);

  const totalDays = range.days.length;
  const elapsed = elapsedDaysIn(range, today);
  const ended = periodHasEnded(range, today);

  const areas = FOCUS_AREAS.map((area) =>
    areaProgress(area, byArea[area], targets[area], elapsed, totalDays, ended)
  );

  const totalTargetHours = totalWeeklyTarget(targets);
  const totalTargetMin = toMinutes(totalTargetHours);
  const volumeStatus = paceStatus({
    actualMinutes: total,
    targetMinutes: totalTargetMin,
    elapsedDays: elapsed,
    totalDays,
    ended,
  });

  const shortfalls = areas
    .filter((a) => !a.met)
    .map((a) => ({ area: a.area, missingHours: a.remainingHours }))
    .sort((a, b) => b.missingHours - a.missingHours);

  const diffMinutes = total - totalTargetMin;
  const unclassifiedMinutes = unclassifiedMinutesInWindow(entries, range.startKey, range.endKey);

  return {
    range,
    ended,
    elapsedDays: elapsed,
    totalTargetHours,
    totalActualHours: toHours(total),
    remainingHours: Math.max(0, toHours(-diffMinutes)),
    overHours: Math.max(0, toHours(diffMinutes)),
    pct: totalTargetMin > 0 ? Math.round((total / totalTargetMin) * 100) : 100,
    expectedHours: toHours((totalTargetMin * Math.min(elapsed, totalDays)) / totalDays),
    volumeStatus,
    areas,
    shortfalls,
    balanced: shortfalls.length === 0,
    volumeMetButUnbalanced: volumeStatus === "goal_met" && shortfalls.length > 0,
    unclassifiedMinutes,
    hasAnyData: total > 0 || unclassifiedMinutes > 0,
  };
}

// -------------------------------------------------------------- monthly view

export interface CompletedWeek {
  startKey: string;
  endKey: string;
  label: string;
  totalHours: number;
  byArea: Record<FocusArea, number>;
  metTotal: boolean;
  metAllAreas: boolean;
}

export interface MonthComparison {
  label: string;
  totalActualHours: number;
  /** Current month minus previous, in hours. */
  diffHours: number;
  /** Percent change, or null when the previous month logged nothing. */
  pct: number | null;
  areas: { area: FocusArea; actualHours: number; diffHours: number }[];
}

export interface MonthlyScoreboard {
  range: PeriodRange;
  daysInMonth: number;
  ended: boolean;
  elapsedDays: number;

  totalTargetHours: number;
  totalActualHours: number;
  diffHours: number;
  pct: number;
  expectedHours: number;
  volumeStatus: PaceStatus;

  areas: AreaProgress[];

  /** Only whole Mon–Sun weeks that have actually finished. */
  completedWeeks: CompletedWeek[];
  completedWeekCount: number;
  weeksMetTotalGoal: number;
  weeksMetAllAreas: number;
  /** Null rather than 0 when no week in the month has finished yet. */
  avgHoursPerCompletedWeek: number | null;

  previous: MonthComparison;
  unclassifiedMinutes: number;
  hasAnyData: boolean;
}

/**
 * Full-month target: the weekly goal prorated by the month's actual length,
 * `weekly × daysInMonth ÷ 7`. A 31-day month asks for more than a 28-day one,
 * which is the point — it is the same weekly rhythm, measured over the month.
 */
export function monthlyTargetHours(weeklyHours: number, daysInMonth: number): number {
  return (weeklyHours * daysInMonth) / 7;
}

/**
 * The Mon–Sun weeks belonging to a month, keyed by the week's *Monday*. A week
 * straddling a month boundary belongs to the month its Monday falls in, so
 * every week is counted once and never split across two monthly recaps.
 */
export function weeksOfMonth(range: PeriodRange): { start: Date; end: Date }[] {
  const weeks: { start: Date; end: Date }[] = [];
  let cursor = startOfFocusWeek(range.start);
  // The month's first Monday may sit in the previous month — skip it there.
  if (dateKey(cursor) < range.startKey) cursor = addDays(cursor, 7);
  while (dateKey(cursor) <= range.endKey) {
    weeks.push({ start: cursor, end: endOfFocusWeek(cursor) });
    cursor = addDays(cursor, 7);
  }
  return weeks;
}

export interface MonthlyInput {
  entries: LogEntryDTO[];
  targets: FocusTargets;
  range: PeriodRange;
  today: Date;
}

export function buildMonthlyScoreboard({
  entries,
  targets,
  range,
  today,
}: MonthlyInput): MonthlyScoreboard {
  const sessions = collectFocusSessions(entries);
  const daysInMonth = getDaysInMonth(range.start);
  const totalDays = range.days.length;
  const elapsed = elapsedDaysIn(range, today);
  const ended = periodHasEnded(range, today);

  const { byArea, total } = minutesInWindow(sessions, range.startKey, range.endKey);

  const areas = FOCUS_AREAS.map((area) =>
    areaProgress(
      area,
      byArea[area],
      monthlyTargetHours(targets[area], daysInMonth),
      elapsed,
      totalDays,
      ended
    )
  );

  const totalTargetHours = monthlyTargetHours(totalWeeklyTarget(targets), daysInMonth);
  const totalTargetMin = toMinutes(totalTargetHours);
  const volumeStatus = paceStatus({
    actualMinutes: total,
    targetMinutes: totalTargetMin,
    elapsedDays: elapsed,
    totalDays,
    ended,
  });

  // Weekly hit rate runs on finished weeks only: a week still in progress has
  // not missed anything yet, and counting it would drag every average down.
  const weeklyTargetMin = FOCUS_AREAS.reduce<Record<FocusArea, number>>(
    (acc, area) => {
      acc[area] = toMinutes(targets[area]);
      return acc;
    },
    emptyByArea()
  );
  const weeklyTotalTargetMin = toMinutes(totalWeeklyTarget(targets));
  const todayKey = dateKey(today);

  const completedWeeks: CompletedWeek[] = [];
  for (const week of weeksOfMonth(range)) {
    const startKey = dateKey(week.start);
    const endKey = dateKey(week.end);
    if (endKey >= todayKey) continue; // still running, or ends today

    const window = minutesInWindow(sessions, startKey, endKey);
    completedWeeks.push({
      startKey,
      endKey,
      label: weekLabel(week.start, week.end),
      totalHours: toHours(window.total),
      byArea: {
        ai_infra: toHours(window.byArea.ai_infra),
        open_source: toHours(window.byArea.open_source),
        sat_research: toHours(window.byArea.sat_research),
      },
      metTotal: window.total + EPSILON >= weeklyTotalTargetMin,
      metAllAreas: FOCUS_AREAS.every(
        (area) => window.byArea[area] + EPSILON >= weeklyTargetMin[area]
      ),
    });
  }

  const completedWeekCount = completedWeeks.length;
  const completedHours = completedWeeks.reduce((sum, w) => sum + w.totalHours, 0);

  // Previous month, same window rules.
  const previousRange = periodRange("month", addDays(range.start, -1));
  const prev = minutesInWindow(sessions, previousRange.startKey, previousRange.endKey);

  const diffMinutes = total - totalTargetMin;

  return {
    range,
    daysInMonth,
    ended,
    elapsedDays: elapsed,
    totalTargetHours,
    totalActualHours: toHours(total),
    diffHours: toHours(diffMinutes),
    pct: totalTargetMin > 0 ? Math.round((total / totalTargetMin) * 100) : 100,
    expectedHours: toHours((totalTargetMin * Math.min(elapsed, totalDays)) / totalDays),
    volumeStatus,
    areas,
    completedWeeks,
    completedWeekCount,
    weeksMetTotalGoal: completedWeeks.filter((w) => w.metTotal).length,
    weeksMetAllAreas: completedWeeks.filter((w) => w.metAllAreas).length,
    avgHoursPerCompletedWeek:
      completedWeekCount > 0 ? completedHours / completedWeekCount : null,
    previous: {
      label: previousRange.label,
      totalActualHours: toHours(prev.total),
      diffHours: toHours(total - prev.total),
      pct: prev.total > 0 ? Math.round(((total - prev.total) / prev.total) * 100) : null,
      areas: FOCUS_AREAS.map((area) => ({
        area,
        actualHours: toHours(prev.byArea[area]),
        diffHours: toHours(byArea[area] - prev.byArea[area]),
      })),
    },
    unclassifiedMinutes: unclassifiedMinutesInWindow(entries, range.startKey, range.endKey),
    hasAnyData: total > 0,
  };
}

// ------------------------------------------------------------------ display

/** `8h`, `7.5h`, `0h` — one decimal, trailing `.0` trimmed. */
export function formatHours(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}h`;
}

/** `+2.5h` / `−1h` / `even`, for signed differences. */
export function formatSignedHours(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  if (rounded === 0) return "even";
  return `${rounded > 0 ? "+" : "−"}${formatHours(Math.abs(rounded))}`;
}

export function formatDuration(minutes: number): string {
  if (minutes <= 0) return "0m";
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/** `yyyy-MM-dd` for a period's start — the key manual results are stored under. */
export function periodStartKey(range: PeriodRange): string {
  return range.startKey;
}
