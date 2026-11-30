import {
  ApplicationDTO,
  DayRatingDTO,
  intensityForMinutes,
  LogEntryDTO,
  Pillar,
  PILLAR_OPTIONS,
} from "@/lib/types";
import { addDays, dateKey } from "@/lib/dateUtils";

// Each submitted application counts as activity on the APPLICATIONS pillar,
// on its applied date. Derived at read-time (not persisted) so it always
// mirrors the current applications list. The nominal duration lets it show up
// in the same minute-based views (Review heatmap intensity, weekly hours) as
// real log entries — one app is a light day, several stack brighter.
export const MINUTES_PER_APPLICATION = 5;

export function applicationsToLogEntries(applications: ApplicationDTO[]): LogEntryDTO[] {
  return applications.map((a) => ({
    id: `app-${a.id}`,
    date: a.appliedDate,
    pillar: "APPLICATIONS" as Pillar,
    task: `Applied — ${a.company}`,
    durationMinutes: MINUTES_PER_APPLICATION,
    output: a.role,
    // Never a focus area: this is a pipeline event projected onto a pillar,
    // not worked time, and the recap scoreboard drops it for that reason.
    focusArea: null,
    createdAt: a.createdAt,
  }));
}

// True for a synthetic application-derived entry (see applicationsToLogEntries).
// These are read-only in the ledger — they aren't rows in the log_entries table.
export function isApplicationEntry(entry: LogEntryDTO): boolean {
  return entry.id.startsWith("app-");
}

// Synthetic entries: read-only, never a focus area, and linked back to the
// page that owns them rather than deletable from the ledger.
export function isDerivedEntry(entry: LogEntryDTO): boolean {
  return isApplicationEntry(entry);
}

export function derivedEntryMeta(entry: LogEntryDTO): { badge: string; href: string } | null {
  if (isApplicationEntry(entry)) return { badge: "Applied", href: "/applications" };
  return null;
}

// Every read-time activity entry the ledger views merge with real sessions.
export function activityLogEntries(applications: ApplicationDTO[]): LogEntryDTO[] {
  return applicationsToLogEntries(applications);
}

export interface PillarDayTotal {
  dayKey: string;
  pillar: Pillar;
  minutes: number;
}

export function pillarDayKey(dayKey: string, pillar: Pillar): string {
  return `${dayKey}::${pillar}`;
}

// Minutes per pillar per day — the unit push/maintain is decided on. Intensity
// is a property of the pillar's whole day, not of a single session: two 30-min
// sessions on Fundamentals are one push, not two maintains.
export function pillarDayTotals(entries: LogEntryDTO[]): Map<string, PillarDayTotal> {
  const totals = new Map<string, PillarDayTotal>();
  for (const entry of entries) {
    const dayKey = entry.date.slice(0, 10);
    const key = pillarDayKey(dayKey, entry.pillar);
    const cur = totals.get(key) ?? { dayKey, pillar: entry.pillar, minutes: 0 };
    cur.minutes += entry.durationMinutes;
    totals.set(key, cur);
  }
  return totals;
}

export function activeDateKeys(
  entries: LogEntryDTO[],
  dayRatings: DayRatingDTO[],
  applications: ApplicationDTO[]
): Set<string> {
  const keys = new Set<string>();
  entries.forEach((e) => keys.add(e.date.slice(0, 10)));
  dayRatings.forEach((r) => keys.add(r.date.slice(0, 10)));
  applications.forEach((a) => keys.add(a.appliedDate.slice(0, 10)));
  return keys;
}

// Lenient streak: if today has no activity yet, count backward starting from
// yesterday instead of showing a broken streak before the day is even over.
export function computeStreak(keys: Set<string>, today: Date = new Date()): number {
  let cursor = keys.has(dateKey(today)) ? today : addDays(today, -1);
  let streak = 0;
  while (keys.has(dateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export interface PillarWeekStat {
  pillar: Pillar;
  hours: number;
  sessions: number;
  // Days in the window the pillar crossed the push threshold, and days it was
  // only kept alive — derived from each day's total, never from a session.
  pushDays: number;
  maintainDays: number;
}

// Always returns all 5 pillars, in canonical order, even at zero hours —
// seeing an untouched pillar is the point of the "push 1-2, maintain the
// rest" philosophy, not something to filter away.
export function weeklyPillarStats(entries: LogEntryDTO[], days: Date[]): PillarWeekStat[] {
  const keys = new Set(days.map(dateKey));
  const stats = new Map<Pillar, PillarWeekStat>(
    PILLAR_OPTIONS.map((p) => [
      p.value,
      { pillar: p.value, hours: 0, sessions: 0, pushDays: 0, maintainDays: 0 },
    ])
  );

  const inWindow = entries.filter((e) => keys.has(e.date.slice(0, 10)));

  for (const entry of inWindow) {
    const stat = stats.get(entry.pillar);
    if (!stat) continue;
    stat.hours += entry.durationMinutes / 60;
    stat.sessions += 1;
  }

  for (const total of pillarDayTotals(inWindow).values()) {
    const stat = stats.get(total.pillar);
    if (!stat) continue;
    if (intensityForMinutes(total.minutes) === "PUSH") stat.pushDays += 1;
    else stat.maintainDays += 1;
  }

  return PILLAR_OPTIONS.map((p) => stats.get(p.value)!);
}

export interface PillarDayActual {
  pillar: Pillar;
  minutes: number;
  sessions: number;
}

export interface DayIntensityBreakdown {
  push: PillarDayActual[];
  maintain: PillarDayActual[];
  totalMinutes: number;
}

// What a day actually was, split by how much time each pillar got. This is a
// plain read of the log — nothing here is a suggestion, so a pillar only shows
// up once it has been worked on, and it lands under exactly one heading: its
// sessions are summed first, then the total decides push or maintain.
export function dayIntensityBreakdown(
  entries: LogEntryDTO[],
  date: Date
): DayIntensityBreakdown {
  const key = dateKey(date);
  const byPillar = new Map<Pillar, PillarDayActual>();
  let totalMinutes = 0;

  for (const entry of entries) {
    if (entry.date.slice(0, 10) !== key) continue;
    const cur = byPillar.get(entry.pillar) ?? { pillar: entry.pillar, minutes: 0, sessions: 0 };
    cur.minutes += entry.durationMinutes;
    cur.sessions += 1;
    byPillar.set(entry.pillar, cur);
    totalMinutes += entry.durationMinutes;
  }

  // Heaviest first, ties on canonical pillar order so the same day always
  // renders the same way.
  const order = new Map(PILLAR_OPTIONS.map((p, i) => [p.value, i]));
  const ranked = [...byPillar.values()].sort(
    (a, b) => b.minutes - a.minutes || order.get(a.pillar)! - order.get(b.pillar)!
  );

  return {
    push: ranked.filter((a) => intensityForMinutes(a.minutes) === "PUSH"),
    maintain: ranked.filter((a) => intensityForMinutes(a.minutes) === "MAINTAIN"),
    totalMinutes,
  };
}

// Days since a pillar was last logged, scanning full history (not just the
// current week) — null means it has never been logged at all.
export function daysSinceLastLog(
  entries: LogEntryDTO[],
  pillar: Pillar,
  today: Date = new Date()
): number | null {
  let lastKey: string | null = null;
  for (const entry of entries) {
    if (entry.pillar !== pillar) continue;
    const key = entry.date.slice(0, 10);
    if (!lastKey || key > lastKey) lastKey = key;
  }
  if (!lastKey) return null;

  const todayKey = dateKey(today);
  const diffMs = new Date(todayKey).getTime() - new Date(lastKey).getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export function neglectedPillars(
  entries: LogEntryDTO[],
  thresholdDays = 7,
  today: Date = new Date()
): { pillar: Pillar; daysSince: number | null }[] {
  return PILLAR_OPTIONS.map((p) => ({
    pillar: p.value,
    daysSince: daysSinceLastLog(entries, p.value, today),
  })).filter((p) => p.daysSince === null || p.daysSince > thresholdDays);
}
