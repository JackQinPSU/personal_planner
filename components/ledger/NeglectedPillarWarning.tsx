"use client";

import { TriangleAlert } from "lucide-react";
import { pillarMeta, Pillar } from "@/lib/types";

export function NeglectedPillarWarning({
  neglected,
}: {
  neglected: { pillar: Pillar; daysSince: number | null }[];
}) {
  if (neglected.length === 0) return null;

  return (
    <div className="animate-enter flex items-start gap-2 rounded border border-[rgba(217,119,6,0.45)] bg-[rgba(217,119,6,0.1)] p-2.5">
      <TriangleAlert size={14} strokeWidth={2} className="mt-px shrink-0 text-warning" />
      <p className="font-mono text-[10px] uppercase leading-[1.5] tracking-[0.06em] text-warning">
        <span className="font-semibold">Neglected · </span>
        {neglected
          .map((n) => {
            const label = pillarMeta(n.pillar).label;
            return n.daysSince === null ? `${label} (never)` : `${label} (${n.daysSince}d)`;
          })
          .join(", ")}
      </p>
    </div>
  );
}
