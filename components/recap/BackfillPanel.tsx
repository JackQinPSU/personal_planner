"use client";

import { useMemo, useState } from "react";
import { Tag } from "lucide-react";
import { FOCUS_AREA_OPTIONS, FocusArea, LogEntryDTO, pillarMeta } from "@/lib/types";
import { isDerivedEntry } from "@/lib/ledgerStats";
import { formatDuration } from "@/lib/focus";
import { SectionCard } from "@/components/recap/Primitives";

interface Group {
  key: string;
  pillar: LogEntryDTO["pillar"];
  task: string;
  ids: string[];
  minutes: number;
}

/**
 * Backfill for sessions logged before focus areas existed.
 *
 * Sessions are grouped by pillar + task name so a recurring task is classified
 * once instead of twenty times, and the assignment is scoped to the period on
 * screen — the button says exactly how many sessions it will touch, so nothing
 * is retagged out of view. Skipping is the default: unclassified is a valid,
 * permanent answer and no session is ever auto-assigned from its pillar.
 */
export function BackfillPanel({
  entries,
  startKey,
  endKey,
  onAssign,
}: {
  entries: LogEntryDTO[];
  startKey: string;
  endKey: string;
  onAssign: (ids: string[], area: FocusArea) => Promise<void>;
}) {
  const [busy, setBusy] = useState<string | null>(null);

  const groups = useMemo(() => {
    const map = new Map<string, Group>();
    const seen = new Set<string>();
    for (const e of entries) {
      if (e.focusArea) continue;
      if (isDerivedEntry(e)) continue;
      if (seen.has(e.id)) continue;
      const day = e.date.slice(0, 10);
      if (day < startKey || day > endKey) continue;
      if (!Number.isFinite(e.durationMinutes) || e.durationMinutes <= 0) continue;
      seen.add(e.id);

      const key = `${e.pillar}::${e.task}`;
      const cur = map.get(key) ?? { key, pillar: e.pillar, task: e.task, ids: [], minutes: 0 };
      cur.ids.push(e.id);
      cur.minutes += e.durationMinutes;
      map.set(key, cur);
    }
    // Heaviest first: the biggest untracked block is the one worth classifying.
    return [...map.values()].sort((a, b) => b.minutes - a.minutes || b.ids.length - a.ids.length);
  }, [entries, startKey, endKey]);

  if (groups.length === 0) return null;

  const totalMinutes = groups.reduce((sum, g) => sum + g.minutes, 0);
  const totalSessions = groups.reduce((sum, g) => sum + g.ids.length, 0);

  async function assign(group: Group, area: FocusArea) {
    setBusy(`${group.key}::${area}`);
    try {
      await onAssign(group.ids, area);
    } finally {
      setBusy(null);
    }
  }

  return (
    <SectionCard
      title="Unassigned time"
      hint="counts toward no focus goal until classified"
      right={
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-faint">
          {formatDuration(totalMinutes)} · {totalSessions} session
          {totalSessions === 1 ? "" : "s"}
        </span>
      }
    >
      <p className="mb-3 flex items-start gap-2 text-[12px] leading-[1.55] text-dim">
        <Tag size={13} className="mt-0.5 shrink-0 text-ghost" />
        Assigning applies to every unclassified session with the same task name inside this
        period. Leave anything that is not focus work alone — it stays counted on its pillar.
      </p>

      <div className="flex flex-col gap-1.5">
        {groups.map((group) => {
          const meta = pillarMeta(group.pillar);
          return (
            <div
              key={group.key}
              className="flex flex-wrap items-center gap-2 rounded border border-edge-mid bg-inset px-3 py-2.5"
            >
              <span
                className="inline-flex shrink-0 items-center rounded-sm px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.08em]"
                style={{ color: meta.color, background: meta.bg }}
              >
                {meta.label}
              </span>
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">
                {group.task}
              </span>
              <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-flame-light">
                {formatDuration(group.minutes)}
              </span>
              <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.08em] text-ghost">
                ×{group.ids.length}
              </span>

              <div className="flex shrink-0 flex-wrap gap-1">
                {FOCUS_AREA_OPTIONS.map((opt) => {
                  const key = `${group.key}::${opt.value}`;
                  const suggested = opt.pillarHome === group.pillar;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={busy !== null}
                      onClick={() => assign(group, opt.value)}
                      title={
                        suggested
                          ? `${opt.label} — usually logged under ${meta.label}`
                          : opt.label
                      }
                      className="rounded-full border px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.08em] transition-[border-color,background,color] duration-150 disabled:opacity-40"
                      style={
                        suggested
                          ? { borderColor: opt.border, background: opt.bg, color: opt.color }
                          : { borderColor: "#2a2c33", background: "#0f1013", color: "#6b7080" }
                      }
                    >
                      {busy === key ? "…" : opt.short}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}
