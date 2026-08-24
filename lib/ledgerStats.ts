import { ApplicationDTO, DayRatingDTO, Intensity, LogEntryDTO, Pillar, PILLAR_OPTIONS } from "@/lib/types";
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
    intensity: "MAINTAIN" as Intensity,
    task: `Applied — ${a.company}`,
    durationMinutes: MINUTES_PER_APPLICATION,
    output: a.role,
    createdAt: a.createdAt,
  }));
}

// True for a synthetic application-derived entry (see applicationsToLogEntries).
// These are read-only in the ledger — they aren't rows in the log_entries table.
export function isApplicationEntry(entry: LogEntryDTO): boolean {
  return entry.id.startsWith("app-");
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
  pushSessions: number;
  maintainSessions: number;
}

// Always returns all 5 pillars, in canonical order, even at zero hours —
// seeing an untouched pillar is the point of the "push 1-2, maintain the
// rest" philosophy, not something to filter away.
export function weeklyPillarStats(entries: LogEntryDTO[], days: Date[]): PillarWeekStat[] {
  const keys = new Set(days.map(dateKey));
  const stats = new Map<Pillar, PillarWeekStat>(
    PILLAR_OPTIONS.map((p) => [
      p.value,
      { pillar: p.value, hours: 0, sessions: 0, pushSessions: 0, maintainSessions: 0 },
    ])
  );

  for (const entry of entries) {
    if (!keys.has(entry.date.slice(0, 10))) continue;
    const stat = stats.get(entry.pillar);
    if (!stat) continue;
    stat.hours += entry.durationMinutes / 60;
    stat.sessions += 1;
    if (entry.intensity === "PUSH") stat.pushSessions += 1;
    else stat.maintainSessions += 1;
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

// What a day actually was, split by the intensity recorded on each session.
// This is a plain read of the log — nothing here is a suggestion, so a pillar
// only shows up once it has been worked on, and it can show up under both
// headings if the day held a push *and* a maintenance session for it.
export function dayIntensityBreakdown(
  entries: LogEntryDTO[],
  date: Date
): DayIntensityBreakdown {
  const key = dateKey(date);
  const buckets = new Map<Intensity, Map<Pillar, PillarDayActual>>([
    ["PUSH", new Map()],
    ["MAINTAIN", new Map()],
  ]);
  let totalMinutes = 0;

  for (const entry of entries) {
    if (entry.date.slice(0, 10) !== key) continue;
    const bucket = buckets.get(entry.intensity);
    if (!bucket) continue;
    const cur = bucket.get(entry.pillar) ?? { pillar: entry.pillar, minutes: 0, sessions: 0 };
    cur.minutes += entry.durationMinutes;
    cur.sessions += 1;
    bucket.set(entry.pillar, cur);
    totalMinutes += entry.durationMinutes;
  }

  // Heaviest first, ties on canonical pillar order so the same day always
  // renders the same way.
  const order = new Map(PILLAR_OPTIONS.map((p, i) => [p.value, i]));
  const ranked = (bucket: Map<Pillar, PillarDayActual>) =>
    [...bucket.values()].sort(
      (a, b) => b.minutes - a.minutes || order.get(a.pillar)! - order.get(b.pillar)!
    );

  return {
    push: ranked(buckets.get("PUSH")!),
    maintain: ranked(buckets.get("MAINTAIN")!),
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
