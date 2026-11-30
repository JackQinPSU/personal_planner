// A Markdown report of one week of log entries: totals, then each day's sessions
// with times, pillar, task and output. Meant to be uploaded to an AI chat for
// analysis, so it states its units and time zone and keeps one session per line.

import { dateKey } from "@/lib/dateUtils";
import { focusAreaMeta, LogEntryDTO, pillarMeta } from "@/lib/types";

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function clock(d: Date): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

// One line per session, so newlines in user text are flattened
function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function cell(text: string): string {
  return oneLine(text).replace(/\|/g, "\\|");
}

function sortTime(e: LogEntryDTO): string {
  return e.startedAt ?? e.createdAt;
}

export function buildWeeklyReport(
  entries: LogEntryDTO[],
  days: Date[],
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
): { markdown: string; filename: string } {
  const keys = days.map(dateKey);
  const byDay = new Map<string, LogEntryDTO[]>(keys.map((k) => [k, []]));
  for (const e of entries) {
    byDay.get(e.date.slice(0, 10))?.push(e);
  }

  const week = keys.flatMap((k) => byDay.get(k)!);
  const total = week.reduce((sum, e) => sum + e.durationMinutes, 0);
  const activeDays = keys.filter((k) => byDay.get(k)!.length > 0).length;
  const timed = week.filter((e) => e.startedAt && e.endedAt).length;

  const sumBy = (keyOf: (e: LogEntryDTO) => string | null) => {
    const map = new Map<string, { minutes: number; count: number }>();
    for (const e of week) {
      const key = keyOf(e);
      if (!key) continue;
      const cur = map.get(key) ?? { minutes: 0, count: 0 };
      cur.minutes += e.durationMinutes;
      cur.count += 1;
      map.set(key, cur);
    }
    return [...map.entries()].sort((a, b) => b[1].minutes - a[1].minutes);
  };

  const first = days[0];
  const last = days[days.length - 1];
  const range = `${first.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${last.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;

  const lines: string[] = [];
  lines.push(`# Weekly time report: ${range}`, "");
  lines.push(`- Total logged: **${formatDuration(total)}** across ${week.length} sessions`);
  lines.push(`- Active days: ${activeDays} of ${days.length}`);
  if (activeDays > 0) {
    lines.push(`- Average per active day: ${formatDuration(Math.round(total / activeDays))}`);
  }
  lines.push(`- Sessions with start/end times: ${timed} of ${week.length}`);
  lines.push(`- Times are local (${timeZone}). Durations are time actually worked, excluding pauses.`);
  lines.push("");

  lines.push("## Time by pillar", "");
  const pillars = sumBy((e) => e.pillar);
  if (pillars.length === 0) {
    lines.push("Nothing logged this week.");
  } else {
    lines.push("| Pillar | Time | Sessions | Share |", "| --- | --- | --- | --- |");
    for (const [p, stat] of pillars) {
      const share = total ? Math.round((stat.minutes / total) * 100) : 0;
      lines.push(
        `| ${cell(pillarMeta(p as LogEntryDTO["pillar"]).label)} | ${formatDuration(stat.minutes)} | ${stat.count} | ${share}% |`
      );
    }
  }
  lines.push("");

  const areas = sumBy((e) => e.focusArea);
  if (areas.length > 0) {
    lines.push("## Time by focus area", "");
    lines.push("| Focus area | Time | Sessions |", "| --- | --- | --- |");
    for (const [a, stat] of areas) {
      lines.push(
        `| ${cell(focusAreaMeta(a as NonNullable<LogEntryDTO["focusArea"]>).label)} | ${formatDuration(stat.minutes)} | ${stat.count} |`
      );
    }
    lines.push("");
  }

  lines.push("## Daily log");
  days.forEach((day, i) => {
    const dayEntries = [...byDay.get(keys[i])!].sort((a, b) => sortTime(a).localeCompare(sortTime(b)));
    const dayTotal = dayEntries.reduce((sum, e) => sum + e.durationMinutes, 0);
    lines.push(
      "",
      `### ${day.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} — ${formatDuration(dayTotal)}`
    );
    if (dayEntries.length === 0) {
      lines.push("- Nothing logged");
      return;
    }
    for (const e of dayEntries) {
      const when =
        e.startedAt && e.endedAt
          ? `${clock(new Date(e.startedAt))}–${clock(new Date(e.endedAt))}`
          : "no time";
      const tags = [pillarMeta(e.pillar).label, e.focusArea ? focusAreaMeta(e.focusArea).label : null]
        .filter(Boolean)
        .join(", ");
      const output = e.output?.trim() ? ` — ${oneLine(e.output)}` : "";
      lines.push(`- ${when} (${formatDuration(e.durationMinutes)}) · [${tags}] ${oneLine(e.task)}${output}`);
    }
  });
  lines.push("");

  return {
    markdown: lines.join("\n"),
    filename: `week-report-${keys[0]}-to-${keys[keys.length - 1]}.md`,
  };
}
