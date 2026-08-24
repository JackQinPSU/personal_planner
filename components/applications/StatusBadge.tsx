"use client";

import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from "@headlessui/react";
import { ChevronDown } from "lucide-react";
import {
  ApplicationStatus,
  PIPELINE_STAGES,
  PipelineStage,
  STATUS_OPTIONS,
  isTerminalStatus,
  stageMeta,
  statusMeta,
} from "@/lib/types";

export function StatusBadge({
  status,
  rejectedAtStage,
  onChange,
  onStageChange,
}: {
  status: ApplicationStatus;
  rejectedAtStage?: PipelineStage | null;
  onChange: (status: ApplicationStatus) => void;
  onStageChange?: (stage: PipelineStage) => void;
}) {
  const meta = statusMeta(status);
  const showStage = isTerminalStatus(status) && !!onStageChange;
  const stage = rejectedAtStage ?? "APPLIED";

  return (
    <div className="flex items-center gap-1">
      {showStage && (
        <>
          <Listbox value={stage} onChange={onStageChange}>
            <div className="relative">
              <ListboxButton
                className="inline-flex items-center gap-1 rounded border border-edge-strong bg-inset px-1.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted transition-colors hover:text-ink"
                title="Stage this application exited from"
              >
                {stageMeta(stage).label}
                <ChevronDown size={10} />
              </ListboxButton>
              <ListboxOptions
                anchor="bottom start"
                className="z-20 mt-1 w-40 rounded border border-edge-strong bg-panel p-1 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.8)] focus:outline-none"
              >
                {PIPELINE_STAGES.map((opt) => (
                  <ListboxOption
                    key={opt.value}
                    value={opt.value}
                    className="cursor-pointer rounded-sm px-2 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted data-focus:bg-hover data-selected:text-ink"
                  >
                    {opt.label} → {meta.label}
                  </ListboxOption>
                ))}
              </ListboxOptions>
            </div>
          </Listbox>
          <span className="font-mono text-[10px] text-faint">→</span>
        </>
      )}

      <Listbox value={status} onChange={onChange}>
        <div className="relative">
          <ListboxButton
            className="inline-flex items-center gap-1.5 rounded border px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] transition-[transform,box-shadow] duration-150 hover:-translate-y-px"
            style={{ color: meta.color, background: meta.bg, borderColor: meta.border }}
          >
            <span
              className="h-[5px] w-[5px] rounded-sm"
              style={{ background: meta.color, boxShadow: `0 0 7px ${meta.color}` }}
            />
            {meta.label}
            <ChevronDown size={11} />
          </ListboxButton>
          <ListboxOptions
            anchor="bottom start"
            className="z-20 mt-1 w-44 rounded border border-edge-strong bg-panel p-1 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.8)] focus:outline-none"
          >
            {STATUS_OPTIONS.map((opt) => (
              <ListboxOption
                key={opt.value}
                value={opt.value}
                className="flex cursor-pointer items-center rounded-sm px-2 py-1.5 data-focus:bg-hover"
              >
                <span
                  className="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em]"
                  style={{ color: opt.color, background: opt.bg, borderColor: opt.border }}
                >
                  <span
                    className="h-[5px] w-[5px] rounded-sm"
                    style={{ background: opt.color, boxShadow: `0 0 7px ${opt.color}` }}
                  />
                  {opt.label}
                </span>
              </ListboxOption>
            ))}
          </ListboxOptions>
        </div>
      </Listbox>
    </div>
  );
}
