"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { FOCUS_AREA_OPTIONS, FocusArea, FocusResultDTO } from "@/lib/types";
import { RESULT_FIELD_MAX } from "@/lib/validation";
import { SectionCard } from "@/components/recap/Primitives";

type Field = "deliverable" | "blocker" | "nextAction";

const FIELD_LABELS: { key: Field; label: string }[] = [
  { key: "deliverable", label: "Result" },
  { key: "blocker", label: "Blocker" },
  { key: "nextAction", label: "Next action" },
];

// Placeholders are per area, not generic: the example has to look like the work
// that area actually produces, or it reads as filler.
const PLACEHOLDERS: Record<FocusArea, Record<Field, string>> = {
  ai_infra: {
    deliverable: "Implemented and benchmarked tiled matrix multiplication",
    blocker: "Shared-memory bank conflicts",
    nextAction: "Profile the kernel with Nsight Compute",
  },
  open_source: {
    deliverable: "Built llama.cpp and traced the inference entry path",
    blocker: "CMake toolchain fights the CUDA backend",
    nextAction: "Open a first issue on the tokenizer path",
  },
  sat_research: {
    deliverable: "Verified reduction CPU-time measurement against raw logs",
    blocker: "Timer includes solver setup, skewing short runs",
    nextAction: "Re-run the benchmark set with the corrected timer",
  },
};

type Draft = Record<FocusArea, Record<Field, string>>;

function emptyDraft(): Draft {
  const blank = { deliverable: "", blocker: "", nextAction: "" };
  return { ai_infra: { ...blank }, open_source: { ...blank }, sat_research: { ...blank } };
}

function draftFrom(results: FocusResultDTO[]): Draft {
  const draft = emptyDraft();
  for (const r of results) {
    if (!(r.focusArea in draft)) continue;
    draft[r.focusArea] = {
      deliverable: r.deliverable ?? "",
      blocker: r.blocker ?? "",
      nextAction: r.nextAction ?? "",
    };
  }
  return draft;
}

/**
 * One short line per focus area, per field. Deliberately single-line inputs
 * with a hard character cap: this is the "what did the time produce" answer on
 * a scoreboard, not a journal.
 */
export function FocusResults({
  results,
  periodLabel,
  onSave,
}: {
  results: FocusResultDTO[];
  periodLabel: string;
  onSave: (area: FocusArea, values: Record<Field, string>) => Promise<void>;
}) {
  const [draft, setDraft] = useState<Draft>(() => draftFrom(results));
  const [saved, setSaved] = useState<FocusArea | null>(null);

  // Results arrive after the first paint and change when the period does, so
  // the draft re-seeds whenever the *stored* copy changes — adjusted during
  // render rather than in an effect, so there is no flash of the old period's
  // text. Local typing never trips it: the signature only tracks server values.
  const signature = results
    .map((r) => `${r.focusArea}:${r.deliverable ?? ""}|${r.blocker ?? ""}|${r.nextAction ?? ""}`)
    .sort()
    .join("::");
  const [syncedSignature, setSyncedSignature] = useState(signature);
  if (syncedSignature !== signature) {
    setSyncedSignature(signature);
    setDraft(draftFrom(results));
  }

  async function commit(area: FocusArea) {
    const stored = results.find((r) => r.focusArea === area);
    const current = draft[area];
    const unchanged =
      (stored?.deliverable ?? "") === current.deliverable &&
      (stored?.blocker ?? "") === current.blocker &&
      (stored?.nextAction ?? "") === current.nextAction;
    if (unchanged) return;

    await onSave(area, current);
    setSaved(area);
    window.setTimeout(() => setSaved((s) => (s === area ? null : s)), 1600);
  }

  return (
    <SectionCard
      title="Results"
      hint={`what the ${periodLabel} produced — one line each`}
    >
      <div className="flex flex-col gap-2">
        {FOCUS_AREA_OPTIONS.map((opt) => (
          <div
            key={opt.value}
            className="rounded-[5px] border border-edge-soft bg-inset px-3.5 py-3"
          >
            <div className="mb-2 flex items-center gap-2">
              <span
                className="h-2 w-2 shrink-0 rounded-sm"
                style={{ background: opt.color, boxShadow: `0 0 8px ${opt.color}` }}
              />
              <span className="text-[12px] font-semibold text-ink">{opt.label}</span>
              {saved === opt.value && (
                <span className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.1em] text-success">
                  <Check size={10} strokeWidth={3} />
                  Saved
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 lg:grid-cols-3">
              {FIELD_LABELS.map((field) => (
                <label key={field.key} className="block">
                  <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.12em] text-dim">
                    {field.label}
                  </span>
                  <input
                    value={draft[opt.value][field.key]}
                    maxLength={RESULT_FIELD_MAX}
                    placeholder={PLACEHOLDERS[opt.value][field.key]}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        [opt.value]: { ...d[opt.value], [field.key]: e.target.value },
                      }))
                    }
                    onBlur={() => commit(opt.value)}
                    className="w-full rounded border border-edge-mid bg-panel px-2.5 py-2 text-[12px] text-ink placeholder:text-ghost outline-none transition-[border-color,box-shadow] duration-150 focus:border-flame focus:shadow-[0_0_0_3px_rgba(251,146,60,0.15)]"
                  />
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}
