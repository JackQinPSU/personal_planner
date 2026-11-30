import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";

export const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function dateKey(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

// Event dates are stored/serialized as UTC-midnight ISO strings. Converting them
// straight through `new Date(iso)` and then comparing with local calendar dates
// (from date-fns, which operate in local time) can shift the day by one for
// users west of UTC. Parse the date-only portion and build a local date instead.
export function toLocalDate(isoDateString: string): Date {
  const [y, m, d] = isoDateString.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function getWeekDays(date: Date): Date[] {
  const start = startOfWeek(date, { weekStartsOn: 0 });
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function getMonthGrid(date: Date): Date[][] {
  const monthStart = startOfMonth(date);
  const monthEnd = endOfMonth(date);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  const weeks: Date[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }
  return weeks;
}

export { addDays, addWeeks, addMonths, isSameDay, isSameMonth, format };

// "Aug 23 – 29, 2026" within a month, "Aug 31 – Sep 6, 2026" across one.
// The year is appended directly rather than asked of Intl: requesting `year`
// alongside a suppressed `month` makes every locale fall back to a malformed
// pattern ("2026 (day: 29)" in en-US, "2026年 (日: 29日)" in zh-CN).
export function weekRangeLabelInternal(currentDate: Date): string {
  const days = getWeekDays(currentDate);
  const start = days[0];
  const end = days[6];
  const sameMonth = start.getMonth() === end.getMonth();
  const startLabel = start.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const endLabel = end.toLocaleDateString(
    undefined,
    sameMonth ? { day: "numeric" } : { month: "short", day: "numeric" }
  );
  return `${startLabel} – ${endLabel}, ${end.getFullYear()}`;
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(minutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60 - 1, minutes));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatHourLabel(hour: number): string {
  const h = hour % 24;
  const period = h < 12 ? "AM" : "PM";
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display} ${period}`;
}

export function formatTimeLabel(time: string): string {
  const minutes = timeToMinutes(time);
  const hour = Math.floor(minutes / 60);
  const min = minutes % 60;
  const period = hour < 12 ? "AM" : "PM";
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return min === 0 ? `${display} ${period}` : `${display}:${String(min).padStart(2, "0")} ${period}`;
}
