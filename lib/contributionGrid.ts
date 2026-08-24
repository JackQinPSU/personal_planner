import { LogEntryDTO, Pillar } from "@/lib/types";
import { addDays, dateKey } from "@/lib/dateUtils";
import { startOfWeek } from "date-fns";

// A GitHub-style contribution calendar: columns are weeks (Sun→Sat rows),
// spanning roughly the last year up to today.
export interface GridCell {
  date: Date;
  key: string;
  minutes: number;
  sessions: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface MonthLabel {
  colIndex: number;
  label: string;
}

export interface PillarGrid {
  weeks: GridCell[][];
  monthLabels: MonthLabel[];
  totalSessions: number;
  totalHours: number;
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
}

const WEEKS_BACK = 52;

// Minutes → intensity bucket. Tuned so a short maintain session still lights
// the cell, while a deep-focus day burns bright.
function levelForMinutes(minutes: number): GridCell["level"] {
  if (minutes <= 0) return 0;
  if (minutes < 30) return 1;
  if (minutes < 60) return 2;
  if (minutes < 120) return 3;
  return 4;
}

function buildDailyMap(entries: LogEntryDTO[], pillar: Pillar) {
  const minutes = new Map<string, number>();
  const sessions = new Map<string, number>();
  for (const e of entries) {
    if (e.pillar !== pillar) continue;
    const key = e.date.slice(0, 10);
    minutes.set(key, (minutes.get(key) ?? 0) + e.durationMinutes);
    sessions.set(key, (sessions.get(key) ?? 0) + 1);
  }
  return { minutes, sessions };
}

// Current streak counted leniently: if today isn't logged yet, start from
// yesterday so an in-progress day doesn't read as a broken streak.
function computeCurrentStreak(active: Set<string>, today: Date): number {
  let cursor = active.has(dateKey(today)) ? today : addDays(today, -1);
  let streak = 0;
  while (active.has(dateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function computeLongestStreak(active: Set<string>): number {
  if (active.size === 0) return 0;
  const sorted = Array.from(active).sort();
  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1]);
    const cur = new Date(sorted[i]);
    const gapDays = Math.round((cur.getTime() - prev.getTime()) / 86400000);
    if (gapDays === 1) {
      run += 1;
      longest = Math.max(longest, run);
    } else {
      run = 1;
    }
  }
  return longest;
}

export function buildPillarGrid(
  entries: LogEntryDTO[],
  pillar: Pillar,
  today: Date = new Date()
): PillarGrid {
  const { minutes, sessions } = buildDailyMap(entries, pillar);

  // Grid spans from the Sunday that starts the week WEEKS_BACK weeks ago,
  // through the current week — so the newest column is always "this week".
  const gridStart = startOfWeek(addDays(today, -WEEKS_BACK * 7), { weekStartsOn: 0 });

  const weeks: GridCell[][] = [];
  const monthLabels: MonthLabel[] = [];
  let lastMonth = -1;

  for (let w = 0; w <= WEEKS_BACK; w++) {
    const week: GridCell[] = [];
    const weekStart = addDays(gridStart, w * 7);
    if (weekStart.getMonth() !== lastMonth) {
      lastMonth = weekStart.getMonth();
      monthLabels.push({
        colIndex: w,
        label: weekStart.toLocaleDateString(undefined, { month: "short" }),
      });
    }
    for (let d = 0; d < 7; d++) {
      const date = addDays(weekStart, d);
      const key = dateKey(date);
      const future = date.getTime() > today.getTime() && key !== dateKey(today);
      const mins = future ? 0 : minutes.get(key) ?? 0;
      week.push({
        date,
        key,
        minutes: mins,
        sessions: future ? 0 : sessions.get(key) ?? 0,
        level: levelForMinutes(mins),
      });
    }
    weeks.push(week);
  }

  const active = new Set(minutes.keys());
  const totalMinutes = Array.from(minutes.values()).reduce((a, b) => a + b, 0);

  return {
    weeks,
    monthLabels,
    totalSessions: Array.from(sessions.values()).reduce((a, b) => a + b, 0),
    totalHours: Math.round((totalMinutes / 60) * 10) / 10,
    activeDays: active.size,
    currentStreak: computeCurrentStreak(active, today),
    longestStreak: computeLongestStreak(active),
  };
}

// Hex (#rrggbb) → rgba string at the given alpha. Pillar colors are all
// 6-digit hex, so no short-form handling is needed.
export function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Cell background per intensity level, in the pillar's color.
export function cellStyle(
  color: string,
  level: GridCell["level"]
): { background: string; boxShadow: string } {
  if (level === 0) {
    return { background: "#0f1013", boxShadow: "inset 0 0 0 1px #1c1e24" };
  }
  const alpha = [0, 0.28, 0.5, 0.72, 1][level];
  return {
    background: hexToRgba(color, alpha),
    boxShadow: level === 4 ? `0 0 8px ${hexToRgba(color, 0.55)}` : "none",
  };
}
