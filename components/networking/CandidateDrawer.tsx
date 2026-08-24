"use client";

import { Fragment, useState } from "react";
import { Dialog, DialogPanel, Transition, TransitionChild } from "@headlessui/react";
import {
  X,
  Search,
  ExternalLink,
  Copy,
  Check,
  Ban,
  ThumbsDown,
  ThumbsUp,
  Send,
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useCandidates } from "@/lib/hooks";
import {
  ApplicationDTO,
  CandidateDTO,
  CandidateStatus,
  candidateStatusMeta,
} from "@/lib/types";
import { cn } from "@/lib/cn";

const CATEGORY_LABELS: Record<string, string> = {
  recruiter: "Recruiter",
  alumnus: "Penn State alum",
  engineer: "Engineer",
  hiring_manager: "Hiring manager",
  recent_intern: "Recent intern",
  other: "Other",
};

function scoreColor(score: number): string {
  if (score >= 85) return "#4ade80";
  if (score >= 70) return "#fb923c";
  return "#8b90a0";
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className={cn(
        "inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors",
        copied ? "text-success" : "text-faint hover:text-body"
      )}
      title="Copy to clipboard"
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function DraftField({
  label,
  value,
  onSave,
}: {
  label: string;
  value: string;
  onSave: (v: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
          {label}
        </span>
        <CopyButton text={draft} />
      </div>
      <textarea
        className="w-full resize-y rounded border border-edge-strong bg-inset px-2.5 py-2 text-[13px] leading-[1.6] text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-flame focus:shadow-[0_0_0_3px_rgba(251,146,60,0.15)]"
        rows={label === "Cold email" ? 5 : 3}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (draft !== value) onSave(draft);
        }}
      />
    </div>
  );
}

function ActionBtn({
  icon,
  label,
  active,
  onClick,
  tone = "default",
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
  tone?: "default" | "green" | "red";
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 rounded border px-2.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] transition-[background,color,border-color,transform] duration-150 hover:-translate-y-px",
        active
          ? "border-flame bg-flame/[0.14] text-flame-light"
          : tone === "green"
            ? "border-success/40 text-success hover:bg-success/[0.1]"
            : tone === "red"
              ? "border-danger/40 text-danger hover:bg-danger/[0.1]"
              : "border-edge-strong text-muted hover:text-ink"
      )}
    >
      {icon}
      {label}
    </button>
  );
}

export function CandidateCard({
  candidate,
  onPatch,
}: {
  candidate: CandidateDTO;
  onPatch: (id: string, data: Partial<CandidateDTO>) => void;
}) {
  const meta = candidateStatusMeta(candidate.status);
  const setStatus = (status: CandidateStatus) => onPatch(candidate.id, { status });
  const sColor = scoreColor(candidate.score);

  return (
    <div className="rounded-md border border-edge-strong bg-card p-[18px] transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-faint">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-[15px] font-semibold text-ink">{candidate.name}</h3>
            <Badge color={meta.color} bg={meta.bg} border={meta.border}>
              {meta.label}
            </Badge>
          </div>
          <p className="mt-0.5 truncate text-xs text-muted">
            {candidate.currentRole ?? "—"}
            {candidate.currentCompany ? ` · ${candidate.currentCompany}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-0.5">
          <span
            className="font-mono text-[24px] font-semibold leading-none tabular-nums"
            style={{ color: sColor, textShadow: `0 0 12px ${sColor}66` }}
          >
            {candidate.score}
          </span>
          <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-dim">
            {CATEGORY_LABELS[candidate.contactCategory] ?? candidate.contactCategory}
          </span>
        </div>
      </div>

      <div className="mt-2.5">
        <div className="h-[5px] w-full overflow-hidden rounded-full bg-inset shadow-[inset_0_0_0_1px_#23252c]">
          <div
            className="h-full rounded-full transition-[width] duration-500"
            style={{
              width: `${candidate.confidence * 100}%`,
              background: sColor,
              boxShadow: `0 0 9px ${sColor}`,
            }}
          />
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[9px] uppercase tracking-[0.1em] text-dim">
          <span>Confidence {(candidate.confidence * 100).toFixed(0)}%</span>
          {candidate.publicEmail && <span className="normal-case tracking-normal">· {candidate.publicEmail}</span>}
        </div>
      </div>

      {candidate.summary && (
        <p className="mt-2.5 text-[13px] leading-[1.65] text-body">{candidate.summary}</p>
      )}
      {candidate.relevanceReason && (
        <p className="mt-2 text-[13px] leading-[1.65] text-body">
          <span className="font-medium text-ink">Why: </span>
          {candidate.relevanceReason}
        </p>
      )}
      {candidate.scoreReason && (
        <p className="mt-1 text-xs italic text-dim">{candidate.scoreReason}</p>
      )}

      {candidate.similarities.length > 0 && (
        <div className="mt-2 space-y-1">
          {candidate.similarities.map((s, i) => (
            <a
              key={i}
              href={s.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-1 text-xs text-body transition-colors hover:text-ink"
            >
              <ExternalLink size={11} className="mt-0.5 shrink-0 text-faint" />
              <span>{s.claim}</span>
            </a>
          ))}
        </div>
      )}

      {candidate.sources.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {candidate.sources.map((url, i) => (
            <a
              key={i}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded border border-edge-strong bg-inset px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-muted transition-colors hover:border-faint hover:text-ink"
            >
              <ExternalLink size={10} />
              source {i + 1}
            </a>
          ))}
        </div>
      )}

      <div className="mt-3 space-y-2.5 border-t border-edge-faint pt-3">
        <DraftField
          label="LinkedIn note"
          value={candidate.linkedinNote ?? ""}
          onSave={(v) => onPatch(candidate.id, { linkedinNote: v })}
        />
        <DraftField
          label="Follow-up"
          value={candidate.followUp ?? ""}
          onSave={(v) => onPatch(candidate.id, { followUp: v })}
        />
        {candidate.coldEmail != null && (
          <DraftField
            label="Cold email"
            value={candidate.coldEmail}
            onSave={(v) => onPatch(candidate.id, { coldEmail: v })}
          />
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <ActionBtn
          icon={<ThumbsUp size={12} />}
          label="Approve"
          tone="green"
          active={candidate.status === "APPROVED"}
          onClick={() => setStatus("APPROVED")}
        />
        <ActionBtn
          icon={<Send size={12} />}
          label="Contacted"
          active={candidate.status === "CONTACTED"}
          onClick={() => setStatus("CONTACTED")}
        />
        <ActionBtn
          icon={<MessageCircle size={12} />}
          label="Replied"
          active={candidate.status === "REPLIED"}
          onClick={() => setStatus("REPLIED")}
        />
        <ActionBtn
          icon={<ThumbsDown size={12} />}
          label="Reject"
          tone="red"
          active={candidate.status === "REJECTED"}
          onClick={() => setStatus("REJECTED")}
        />
        <ActionBtn
          icon={<Ban size={12} />}
          label="Block"
          tone="red"
          active={candidate.status === "BLOCKED"}
          onClick={() => setStatus("BLOCKED")}
        />
      </div>
    </div>
  );
}

export function CandidateDrawer({
  application,
  open,
  onClose,
}: {
  application: ApplicationDTO | null;
  open: boolean;
  onClose: () => void;
}) {
  const { candidates, mutate } = useCandidates(application?.id ?? null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runPipeline() {
    if (!application) return;
    setRunning(true);
    setError(null);
    try {
      const res = await fetch(`/api/networking/applications/${application.id}/run`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Pipeline failed");
      mutate(data.candidates, { revalidate: false });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Pipeline failed");
    } finally {
      setRunning(false);
    }
  }

  async function patchCandidate(id: string, data: Partial<CandidateDTO>) {
    mutate(
      candidates.map((c) => (c.id === id ? { ...c, ...data } : c)),
      { revalidate: false }
    );
    await fetch(`/api/networking/candidates/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    mutate();
  }

  return (
    <Transition show={open} as={Fragment}>
      <Dialog onClose={onClose} className="relative z-50">
        <TransitionChild
          as={Fragment}
          enter="ease-out duration-150"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-100"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
        </TransitionChild>

        <div className="fixed inset-y-0 right-0 flex max-w-full">
          <TransitionChild
            as={Fragment}
            enter="transform transition ease-out duration-200"
            enterFrom="translate-x-full"
            enterTo="translate-x-0"
            leave="transform transition ease-in duration-150"
            leaveFrom="translate-x-0"
            leaveTo="translate-x-full"
          >
            <DialogPanel className="flex h-full w-screen max-w-[560px] flex-col border-l border-edge-strong bg-base shadow-[0_24px_60px_-16px_rgba(0,0,0,0.8)]">
              <div className="flex items-start justify-between gap-2 border-b border-edge-soft bg-panel px-5 py-4">
                <div className="min-w-0">
                  <h2 className="font-mono text-[13px] font-semibold uppercase tracking-[0.06em] text-ink">
                    People at {application?.company}
                  </h2>
                  <p className="truncate text-xs text-dim">{application?.role}</p>
                </div>
                <button
                  onClick={onClose}
                  className="rounded p-1 text-faint transition-colors hover:bg-hover hover:text-ink"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 border-b border-edge-soft bg-panel px-5 py-2.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-dim">
                  {candidates.length} candidate{candidates.length === 1 ? "" : "s"}
                  {application && !application.networkingEnabled && " · disabled"}
                </span>
                <Button size="sm" variant="info" onClick={runPipeline} disabled={running}>
                  <Search size={13} />
                  {running ? "Researching…" : "Find people"}
                </Button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {error && (
                  <div className="rounded border border-danger/40 bg-danger/[0.08] px-3 py-2 text-xs text-danger">
                    {error}
                  </div>
                )}
                {running && (
                  <div className="relative overflow-hidden rounded border border-info/35 bg-info/[0.06] px-3 py-2.5 text-xs text-info">
                    Searching public sources and drafting outreach — nothing is sent.
                    <span className="pointer-events-none absolute inset-y-0 left-0 w-[28%] bg-gradient-to-r from-transparent via-info/25 to-transparent [animation:j-scan_1.4s_linear_infinite]" />
                  </div>
                )}
                {candidates.map((c) => (
                  <CandidateCard key={c.id} candidate={c} onPatch={patchCandidate} />
                ))}
                {candidates.length === 0 && !running && (
                  <div className="py-16 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-faint">
                    No candidates yet — click Find people
                  </div>
                )}
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </Dialog>
    </Transition>
  );
}
