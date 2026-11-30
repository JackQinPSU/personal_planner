"use client";

import { Check, Minus, TrendingDown, TrendingUp, X } from "lucide-react";
import { PACE_LABELS, PaceStatus, formatHours } from "@/lib/focus";

/**
 * Status is never carried by colour alone: every pill has a word and a shape.
 * Colour is the third signal, for people already scanning fast.
 */
const STATUS_STYLE: Record<
  PaceStatus,
  { color: string; bg: string; border: string; Icon: typeof Check }
> = {
  goal_met: {
    color: "#4ade80",
    bg: "rgba(74,222,128,.12)",
    border: "rgba(74,222,128,.5)",
    Icon: Check,
  },
  on_pace: {
    color: "#22d3ee",
    bg: "rgba(34,211,238,.1)",
    border: "rgba(34,211,238,.45)",
    Icon: TrendingUp,
  },
  behind_pace: {
    color: "#fbbf24",
    bg: "rgba(251,191,36,.1)",
    border: "rgba(251,191,36,.45)",
    Icon: TrendingDown,
  },
  missed: {
    color: "#f87171",
    bg: "rgba(248,113,113,.1)",
    border: "rgba(248,113,113,.45)",
    Icon: X,
  },
  not_started: {
    color: "#6b7080",
    bg: "#0f1013",
    border: "#2a2c33",
    Icon: Minus,
  },
};

export function StatusPill({
  status,
  size = "sm",
  title,
}: {
  status: PaceStatus;
  size?: "sm" | "xs";
  title?: string;
}) {
  const { color, bg, border, Icon } = STATUS_STYLE[status];
  return (
    <span
      title={title}
      className={`inline-flex shrink-0 items-center gap-1 rounded-sm border font-mono font-semibold uppercase tracking-[0.1em] ${
        size === "xs" ? "px-1.5 py-0.5 text-[9px]" : "px-2 py-1 text-[10px]"
      }`}
      style={{ color, background: bg, borderColor: border }}
    >
      <Icon size={size === "xs" ? 9 : 11} strokeWidth={3} />
      {PACE_LABELS[status]}
    </span>
  );
}

export function statusColor(status: PaceStatus): string {
  return STATUS_STYLE[status].color;
}

/**
 * Progress toward a target. The fill is capped at 100% of the track so bars
 * stay comparable, and anything past target is called out by the number beside
 * it instead. `pacePct` draws today's expected line — the thing that makes
 * "behind pace" legible rather than just a colour.
 */
export function ProgressBar({
  pct,
  color,
  pacePct,
  height = 6,
}: {
  pct: number;
  color: string;
  pacePct?: number | null;
  height?: number;
}) {
  const fill = Math.max(0, Math.min(100, pct));
  const over = pct > 100;
  const pace = pacePct == null ? null : Math.max(0, Math.min(100, pacePct));

  return (
    <div
      className="relative w-full overflow-hidden rounded-full border border-edge-mid bg-inset"
      style={{ height }}
      role="img"
      aria-label={`${Math.round(pct)} percent of target`}
    >
      <div
        className="h-full rounded-full transition-[width] duration-300"
        style={{
          width: `${fill}%`,
          background: color,
          boxShadow: over ? `0 0 10px ${color}` : undefined,
        }}
      />
      {pace !== null && pace > 0 && pace < 100 && (
        <span
          className="absolute top-0 h-full w-px"
          style={{ left: `${pace}%`, background: "#f4f4f5", opacity: 0.55 }}
          title="Expected by today"
        />
      )}
    </div>
  );
}

/**
 * The "exactly how many hours am I missing" number — question 3 of the brief,
 * so it is always a concrete figure, never just a direction.
 */
export function GapNumber({
  remainingHours,
  overHours,
  className = "",
}: {
  remainingHours: number;
  overHours: number;
  className?: string;
}) {
  const short = remainingHours > 0.05;
  const over = overHours > 0.05;

  if (!short && !over) {
    return (
      <span
        className={`font-mono text-[11px] font-semibold tabular-nums text-success ${className}`}
      >
        exactly on target
      </span>
    );
  }

  return (
    <span
      className={`font-mono text-[11px] font-semibold tabular-nums ${className}`}
      style={{ color: short ? "#fdba74" : "#4ade80" }}
    >
      {short ? `${formatHours(remainingHours)} short` : `${formatHours(overHours)} over`}
    </span>
  );
}

export function SectionCard({
  title,
  hint,
  right,
  children,
  className = "",
}: {
  title: string;
  hint?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-md border border-edge-strong bg-card p-[18px] ${className}`}>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-dim">
            {title}
          </h3>
          {hint && (
            <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-ghost">
              {hint}
            </span>
          )}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}
