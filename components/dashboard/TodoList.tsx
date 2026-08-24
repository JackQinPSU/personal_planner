"use client";

import { FormEvent, MouseEvent, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { PILLAR_OPTIONS, Pillar, TodoDTO, pillarMeta } from "@/lib/types";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

// A completed row plays its reward beat at full opacity, *then* collapses out
// of the list — so the payoff is always seen before the row leaves.
const REWARD_MS = 340;
const COLLAPSE_MS = 420;

type Phase = "reward" | "collapse";

interface Particle {
  id: number;
  x: number;
  y: number;
  bg: string;
  dx: string;
  dy: string;
}

const CONFETTI_COLORS = ["#fbbf24", "#fb923c", "#4ade80", "#22d3ee", "#a78bfa", "#ffffff"];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let particleId = 0;

function burst(x: number, y: number): Particle[] {
  const count = 16;
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.35;
    const distance = 50 + Math.random() * 70;
    return {
      id: particleId++,
      x,
      y,
      bg: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      dx: `${Math.cos(angle) * distance}px`,
      dy: `${Math.sin(angle) * distance}px`,
    };
  });
}

export function TodoList({
  todos,
  onAdd,
  onComplete,
  onDelete,
}: {
  todos: TodoDTO[];
  onAdd: (data: { text: string; pillar: Pillar | null }) => Promise<void>;
  onComplete: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [text, setText] = useState("");
  const [pillar, setPillar] = useState<Pillar | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [phases, setPhases] = useState<Record<string, Phase>>({});
  const [particles, setParticles] = useState<Particle[]>([]);
  const [rings, setRings] = useState<{ id: number; x: number; y: number }[]>([]);
  const cardRef = useRef<HTMLDivElement>(null);

  function setPhase(id: string, phase: Phase | null) {
    setPhases((prev) => {
      const next = { ...prev };
      if (phase) next[id] = phase;
      else delete next[id];
      return next;
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setSubmitting(true);
    try {
      await onAdd({ text: text.trim(), pillar });
      setText("");
    } finally {
      setSubmitting(false);
    }
  }

  // Confetti and the ring burst live at card level rather than inside the row:
  // the row fades and collapses, and the effects must outlive it.
  function spawnFx(row: HTMLElement) {
    const card = cardRef.current;
    if (!card) return;
    const cardRect = card.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    // Centre of the checkbox: row padding (12px) + half the 18px box.
    const x = rowRect.left - cardRect.left + 21;
    const y = rowRect.top - cardRect.top + rowRect.height / 2;

    const ringId = particleId++;
    setRings((prev) => [...prev, { id: ringId, x, y }]);
    const bits = burst(x, y);
    setParticles((prev) => [...prev, ...bits]);

    setTimeout(() => {
      setRings((prev) => prev.filter((r) => r.id !== ringId));
      const spawned = new Set(bits.map((b) => b.id));
      setParticles((prev) => prev.filter((p) => !spawned.has(p.id)));
    }, 1300);
  }

  async function handleComplete(e: MouseEvent<HTMLButtonElement>, todo: TodoDTO) {
    if (phases[todo.id]) return;
    spawnFx(e.currentTarget);
    setPhase(todo.id, "reward");

    // Start the write immediately, but let the animation run its full course
    // regardless of how fast (or slow) the request comes back.
    const write = onComplete(todo.id);
    await sleep(REWARD_MS);
    setPhase(todo.id, "collapse");
    await sleep(COLLAPSE_MS);
    try {
      await write;
    } catch {
      // Swallowed: clearing the phase below puts the row back rather than
      // leaving a completed-looking row that never actually saved.
    } finally {
      setPhase(todo.id, null);
    }
  }

  const open = todos.filter((t) => !t.done);

  return (
    <div
      ref={cardRef}
      className="animate-enter relative rounded-md border border-edge-strong bg-card p-5"
      style={{ animationDelay: "0.08s" }}
    >
      <div className="mb-3.5 flex items-center justify-between">
        <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-dim">
          Todo
        </h3>
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-faint tabular-nums">
          {open.length} open
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mb-3.5">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {PILLAR_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setPillar((p) => (p === opt.value ? null : opt.value))}
              className="rounded-full border px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.08em] transition-[border-color,background,color,transform] duration-150 hover:-translate-y-px"
              style={
                pillar === opt.value
                  ? { borderColor: opt.color, background: `${opt.color}26`, color: opt.color }
                  : { borderColor: "#2a2c33", background: "#0f1013", color: "#6b7080" }
              }
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add a todo…"
            className="flex-1"
          />
          <Button type="submit" size="sm" disabled={submitting || !text.trim()}>
            + Add
          </Button>
        </div>
      </form>

      {open.length === 0 ? (
        <p className="py-6 text-center font-mono text-[11px] uppercase tracking-[0.1em] text-faint">
          Board clear
        </p>
      ) : (
        <ul className="flex flex-col">
          {open.map((todo, i) => {
            const phase = phases[todo.id];
            const meta = todo.pillar ? pillarMeta(todo.pillar) : null;
            const accent = meta?.color ?? "#fb923c";
            const collapsing = phase === "collapse";
            return (
              <li
                key={todo.id}
                className={cn(
                  "grid transition-[grid-template-rows,margin-bottom] duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
                  collapsing ? "mb-0" : "mb-[7px]"
                )}
                style={{ gridTemplateRows: collapsing ? "0fr" : "1fr" }}
              >
                <div className="min-h-0 overflow-hidden">
                  <div
                    className={cn(
                      "animate-row group relative flex items-center gap-3 rounded border border-edge-mid bg-inset px-3 py-2.5 transition-[opacity,transform,border-color,background] duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
                      collapsing && "translate-x-7 opacity-0",
                      !phase && "hover:translate-x-[3px] hover:border-faint hover:bg-hover"
                    )}
                    style={{
                      animationDelay: `${i * 50}ms`,
                      ...(phase
                        ? { borderColor: "rgba(74,222,128,.5)", background: "rgba(74,222,128,.08)" }
                        : null),
                    }}
                  >
                    <span
                      className="absolute left-0 top-0 bottom-0 w-0.5 rounded-l transition-[background,box-shadow] duration-200"
                      style={{
                        background: phase ? "#4ade80" : accent,
                        boxShadow: `0 0 8px ${phase ? "#4ade80" : accent}`,
                      }}
                    />

                    <button
                      type="button"
                      onClick={(e) => handleComplete(e, todo)}
                      disabled={Boolean(phase)}
                      aria-label={`Complete ${todo.text}`}
                      className={cn(
                        "relative flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] border transition-[border-color,background,transform,box-shadow] duration-150",
                        phase
                          ? "scale-110 border-success bg-success/25 shadow-[0_0_14px_rgba(74,222,128,.55)]"
                          : "border-ghost bg-base hover:scale-110 hover:border-success hover:bg-success/10 hover:shadow-[0_0_12px_rgba(74,222,128,.35)] active:scale-95"
                      )}
                    >
                      {phase ? (
                        <Check size={12} strokeWidth={3} className="animate-check text-success" />
                      ) : (
                        <Check
                          size={12}
                          strokeWidth={3}
                          className="text-ghost opacity-0 transition-opacity duration-150 group-hover:opacity-60"
                        />
                      )}
                    </button>

                    {meta && (
                      <span
                        className="w-[92px] shrink-0 truncate font-mono text-[10px] uppercase tracking-[0.08em]"
                        style={{ color: phase ? "#4ade80" : meta.color }}
                      >
                        {meta.label}
                      </span>
                    )}

                    <span className="relative min-w-0 flex-1 truncate text-[13px] text-ink-2">
                      {todo.text}
                      {phase && (
                        <span className="animate-strike absolute left-0 top-1/2 h-px w-full bg-success" />
                      )}
                    </span>

                    {phase ? (
                      <span className="animate-pop shrink-0 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-success">
                        Done
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onDelete(todo.id)}
                        aria-label={`Delete ${todo.text}`}
                        className="shrink-0 text-faint opacity-0 transition-[color,opacity] duration-150 hover:text-danger group-hover:opacity-100"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* FX layer — sits above the rows and survives their collapse. */}
      <div className="pointer-events-none absolute inset-0 overflow-visible">
        {rings.map((r) => (
          /* j-ring animates `transform`, so centring has to come from margins. */
          <span
            key={r.id}
            className="animate-ring absolute h-[18px] w-[18px] rounded-full border-2 border-success"
            style={{ left: r.x, top: r.y, marginLeft: -9, marginTop: -9 }}
          />
        ))}
        {particles.map((p) => (
          <span
            key={p.id}
            className="animate-conf absolute h-[7px] w-[7px] rounded-[2px]"
            style={
              {
                left: p.x,
                top: p.y,
                marginLeft: -3.5,
                marginTop: -3.5,
                background: p.bg,
                "--dx": p.dx,
                "--dy": p.dy,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
