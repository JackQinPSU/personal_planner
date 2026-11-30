"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, RotateCcw } from "lucide-react";
import { useFocusTargets } from "@/lib/hooks";
import { resolveTargets, totalWeeklyTarget } from "@/lib/focus";
import {
  DEFAULT_WEEKLY_TARGET_HOURS,
  FOCUS_AREA_OPTIONS,
  FocusArea,
  FocusTargets,
} from "@/lib/types";
import { Button } from "@/components/ui/Button";

type Draft = Record<FocusArea, string>;

function draftFrom(targets: FocusTargets): Draft {
  return {
    ai_infra: String(targets.ai_infra),
    open_source: String(targets.open_source),
    sat_research: String(targets.sat_research),
  };
}

export default function SettingsPage() {
  const { focusTargets, isLoading, mutate } = useFocusTargets();
  const stored = useMemo(() => resolveTargets(focusTargets), [focusTargets]);

  const [draft, setDraft] = useState<Draft>(() => draftFrom(stored));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Adopt the server values once they land, but never clobber an edit in
  // progress — this only fires when the stored numbers themselves change, and
  // is adjusted during render rather than in an effect.
  const signature = `${stored.ai_infra}|${stored.open_source}|${stored.sat_research}`;
  const [syncedSignature, setSyncedSignature] = useState(signature);
  if (syncedSignature !== signature) {
    setSyncedSignature(signature);
    setDraft(draftFrom(stored));
  }

  const parsed = useMemo(() => {
    const out = {} as FocusTargets;
    for (const opt of FOCUS_AREA_OPTIONS) {
      const n = Number(draft[opt.value]);
      out[opt.value] = Number.isFinite(n) && n >= 0 ? n : 0;
    }
    return out;
  }, [draft]);

  const invalid = FOCUS_AREA_OPTIONS.some((o) => {
    const n = Number(draft[o.value]);
    return draft[o.value].trim() === "" || !Number.isFinite(n) || n < 0 || n > 168;
  });
  const dirty = signature !== `${parsed.ai_infra}|${parsed.open_source}|${parsed.sat_research}`;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (invalid || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/focus-targets", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targets: FOCUS_AREA_OPTIONS.map((o) => ({
            focusArea: o.value,
            weeklyHours: parsed[o.value],
          })),
        }),
      });
      if (!res.ok) return;
      mutate(await res.json(), { revalidate: false });
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-8 pb-24 pt-8">
      <div className="animate-enter mb-[18px]">
        <h1 className="font-mono text-[11px] font-semibold uppercase tracking-[0.26em] text-dim">
          Settings
        </h1>
        <p className="mt-1 font-mono text-[22px] font-semibold text-ink">WEEKLY TARGETS</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-md border border-edge-strong bg-card p-[18px]"
      >
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-dim">
            Focus-area goals
          </h3>
          <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ghost">
            hours per Mon–Sun week
          </span>
        </div>

        <p className="mb-3.5 text-[12px] leading-[1.6] text-dim">
          These grade the recap scoreboard and nothing else — the five pillars, the ledger and
          the dashboard are untouched by them. Monthly targets are derived: weekly × days in
          month ÷ 7.
        </p>

        {isLoading ? (
          <p className="py-8 text-center font-mono text-[11px] uppercase tracking-[0.1em] text-faint">
            Loading…
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {FOCUS_AREA_OPTIONS.map((opt) => {
              const isDefault = parsed[opt.value] === DEFAULT_WEEKLY_TARGET_HOURS[opt.value];
              return (
                <div
                  key={opt.value}
                  className="flex flex-wrap items-center gap-3 rounded-[5px] border border-edge-soft bg-inset px-3.5 py-3"
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-sm"
                    style={{ background: opt.color, boxShadow: `0 0 8px ${opt.color}` }}
                  />
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor={`target-${opt.value}`}
                      className="block text-[13px] font-semibold text-ink"
                    >
                      {opt.label}
                    </label>
                    <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-ghost">
                      usually {opt.pillarHome.replace("_", " ").toLowerCase()} ·{" "}
                      {isDefault ? "default" : `default ${DEFAULT_WEEKLY_TARGET_HOURS[opt.value]}h`}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <input
                      id={`target-${opt.value}`}
                      type="number"
                      min={0}
                      max={168}
                      step={0.5}
                      value={draft[opt.value]}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, [opt.value]: e.target.value }))
                      }
                      className="w-20 rounded border border-edge-strong bg-panel px-2.5 py-2 text-center font-mono text-[13px] tabular-nums text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-flame focus:shadow-[0_0_0_3px_rgba(251,146,60,0.15)]"
                    />
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-dim">
                      h / wk
                    </span>
                  </div>
                </div>
              );
            })}

            <div className="mt-1 flex items-center justify-between rounded-[5px] border border-edge-strong bg-panel px-3.5 py-3">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                Weekly total
              </span>
              <span className="font-mono text-[18px] font-semibold tabular-nums text-flame-light">
                {totalWeeklyTarget(parsed)}h
              </span>
            </div>
          </div>
        )}

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <Button type="submit" size="sm" disabled={invalid || saving || !dirty}>
            {saving ? "Saving…" : "Save targets"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => setDraft(draftFrom(DEFAULT_WEEKLY_TARGET_HOURS))}
          >
            <RotateCcw size={12} />
            Reset to 8 / 3 / 7
          </Button>
          {saved && (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-success">
              <Check size={11} strokeWidth={3} />
              Saved
            </span>
          )}
          {invalid && (
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-danger">
              Enter 0–168 hours for every area
            </span>
          )}
          <Link
            href="/recap"
            className="ml-auto inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-muted transition-colors hover:text-ink"
          >
            Back to recap
            <ArrowUpRight size={12} />
          </Link>
        </div>
      </form>
    </div>
  );
}
