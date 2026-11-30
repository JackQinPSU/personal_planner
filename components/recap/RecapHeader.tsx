"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import { PeriodKind, PeriodRange } from "@/lib/focus";
import { cn } from "@/lib/cn";

const KINDS: { value: PeriodKind; label: string }[] = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

export function RecapHeader({
  range,
  isCurrent,
  onKindChange,
  onStep,
  onNow,
}: {
  range: PeriodRange;
  isCurrent: boolean;
  onKindChange: (kind: PeriodKind) => void;
  onStep: (delta: -1 | 1) => void;
  onNow: () => void;
}) {
  return (
    <div className="animate-enter mb-[18px] flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-mono text-[11px] font-semibold uppercase tracking-[0.26em] text-dim">
          Recap · Focus goals
        </h1>
        <p className="mt-1 font-mono text-[22px] font-semibold text-ink">
          {range.label.toUpperCase()}
        </p>
        <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-faint">
          {range.startKey} → {range.endKey}
          {range.kind === "week" && " · Mon–Sun"}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded border border-edge-strong bg-inset p-0.5">
          {KINDS.map((k) => (
            <button
              key={k.value}
              type="button"
              onClick={() => onKindChange(k.value)}
              className={cn(
                "rounded-sm px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors",
                range.kind === k.value ? "bg-flame text-panel" : "text-muted hover:text-ink"
              )}
            >
              {k.label}
            </button>
          ))}
        </div>

        <div className="flex items-center overflow-hidden rounded border border-edge-strong bg-panel">
          <button
            onClick={() => onStep(-1)}
            title={`Previous ${range.kind}`}
            className="p-2 text-muted transition-colors hover:bg-hover hover:text-ink"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            onClick={onNow}
            disabled={isCurrent}
            className={cn(
              "border-x border-edge-strong px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors",
              isCurrent ? "text-faint" : "text-muted hover:bg-hover hover:text-ink"
            )}
          >
            {range.kind === "week" ? "This week" : "This month"}
          </button>
          <button
            onClick={() => onStep(1)}
            disabled={isCurrent}
            title={`Next ${range.kind}`}
            className={cn(
              "p-2 transition-colors",
              isCurrent ? "text-faint" : "text-muted hover:bg-hover hover:text-ink"
            )}
          >
            <ChevronRight size={15} />
          </button>
        </div>

        <Link
          href="/settings"
          title="Edit weekly targets"
          className="inline-flex items-center gap-1.5 rounded border border-edge-strong bg-panel px-2.5 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted transition-colors hover:bg-hover hover:text-ink"
        >
          <SlidersHorizontal size={13} />
          Targets
        </Link>
      </div>
    </div>
  );
}
