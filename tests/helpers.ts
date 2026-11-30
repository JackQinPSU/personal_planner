import { FocusArea, LogEntryDTO, Pillar } from "@/lib/types";

let seq = 0;

/**
 * A log entry as the API actually serializes one: `date` is the ISO string of a
 * UTC-midnight `DateTime`, which is what every reader in the app slices a
 * `yyyy-MM-dd` key out of.
 */
export function entry(init: {
  date: string;
  minutes: number;
  focusArea?: FocusArea | null;
  pillar?: Pillar;
  task?: string;
  id?: string;
}): LogEntryDTO {
  seq += 1;
  return {
    id: init.id ?? `e${seq}`,
    date: `${init.date}T00:00:00.000Z`,
    pillar: init.pillar ?? "FUNDAMENTALS",
    task: init.task ?? `task ${seq}`,
    durationMinutes: init.minutes,
    output: null,
    focusArea: init.focusArea ?? null,
    createdAt: `${init.date}T12:00:00.000Z`,
  };
}

/** A synthetic application-derived entry, exactly as applicationsToLogEntries builds it. */
export function appEntry(init: { date: string; minutes?: number }): LogEntryDTO {
  seq += 1;
  return {
    id: `app-${seq}`,
    date: `${init.date}T00:00:00.000Z`,
    pillar: "APPLICATIONS",
    task: "Applied — Example Co",
    durationMinutes: init.minutes ?? 5,
    output: "SWE Intern",
    focusArea: null,
    createdAt: `${init.date}T12:00:00.000Z`,
  };
}

/** Local midnight of a `yyyy-MM-dd` day — how the app builds calendar dates. */
export function localDay(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** `h` hours of focus work on one day. */
export function hours(date: string, focusArea: FocusArea, h: number): LogEntryDTO {
  return entry({ date, minutes: Math.round(h * 60), focusArea });
}
