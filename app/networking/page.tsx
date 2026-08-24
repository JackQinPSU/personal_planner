"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Users, ExternalLink } from "lucide-react";
import { useNetworkingInbox } from "@/lib/hooks";
import { CandidateCard } from "@/components/networking/CandidateDrawer";
import { Badge } from "@/components/ui/Badge";
import {
  CandidateDTO,
  InboxApplicationRef,
  InboxCandidateDTO,
  priorityMeta,
} from "@/lib/types";
import { cn } from "@/lib/cn";

// A CONTACTED candidate with no reply after this many days is "due" for a follow-up.
const FOLLOWUP_DUE_DAYS = 5;

type TabKey = "new" | "approved" | "followups" | "contacted" | "replied" | "empty";

function daysSince(iso: string | null): number | null {
  if (!iso) return null;
  return (Date.now() - new Date(iso).getTime()) / 86_400_000;
}

function ApplicationHeader({ app }: { app: InboxApplicationRef }) {
  const p = priorityMeta(app.priority);
  return (
    <Link
      href="/applications"
      className="mb-1.5 flex items-center gap-2 text-xs text-muted transition-colors hover:text-ink"
    >
      <span className="font-mono font-semibold uppercase tracking-[0.06em] text-body">
        {app.company}
      </span>
      <span className="text-ghost">·</span>
      <span className="truncate">{app.role}</span>
      <Badge color={p.color} bg={p.bg} border={p.border}>
        {p.label}
      </Badge>
      <ExternalLink size={11} className="text-faint" />
    </Link>
  );
}

export default function NetworkingInboxPage() {
  const { candidates, emptyApplications, isLoading, mutate } = useNetworkingInbox();
  const [tab, setTab] = useState<TabKey>("new");

  async function patchCandidate(id: string, data: Partial<CandidateDTO>) {
    mutate(
      (prev) =>
        prev && {
          ...prev,
          candidates: prev.candidates.map((c) =>
            c.id === id ? { ...c, ...data } : c
          ),
        },
      { revalidate: false }
    );
    await fetch(`/api/networking/candidates/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    mutate();
  }

  const groups = useMemo(() => {
    const isFollowupDue = (c: InboxCandidateDTO) => {
      if (c.status !== "CONTACTED") return false;
      const d = daysSince(c.contactedAt);
      return d != null && d >= FOLLOWUP_DUE_DAYS;
    };
    return {
      new: candidates.filter((c) => c.status === "PENDING"),
      approved: candidates.filter((c) => c.status === "APPROVED"),
      followups: candidates.filter(isFollowupDue),
      contacted: candidates.filter((c) => c.status === "CONTACTED"),
      replied: candidates.filter((c) => c.status === "REPLIED"),
    };
  }, [candidates]);

  const TABS: { key: TabKey; label: string; count: number }[] = [
    { key: "new", label: "New candidates", count: groups.new.length },
    { key: "approved", label: "Ready to send", count: groups.approved.length },
    { key: "followups", label: "Follow-ups due", count: groups.followups.length },
    { key: "contacted", label: "Contacted", count: groups.contacted.length },
    { key: "replied", label: "Replies", count: groups.replied.length },
    { key: "empty", label: "No candidates yet", count: emptyApplications.length },
  ];

  const active = tab === "empty" ? [] : groups[tab];

  return (
    <div className="mx-auto max-w-4xl px-8 pb-24 pt-8">
      <div className="animate-enter mb-[18px] flex items-start gap-2.5">
        <Users size={20} className="mt-1 text-info" style={{ filter: "drop-shadow(0 0 8px rgba(34,211,238,.5))" }} />
        <div>
          <h1 className="font-mono text-[11px] font-semibold uppercase tracking-[0.26em] text-dim">
            Networking
          </h1>
          <p className="mt-1 font-mono text-[22px] font-semibold text-ink">
            {candidates.length} CANDIDATES
          </p>
          <p className="mt-1 text-[13px] text-dim">
            Review, approve, and track outreach — nothing is ever sent automatically.
          </p>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "inline-flex items-center gap-2 rounded border px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.1em] transition-colors",
              tab === t.key
                ? "border-flame bg-flame/[0.12] text-flame-light"
                : "border-edge-strong bg-panel text-muted hover:text-ink"
            )}
          >
            {t.label}
            <span
              key={t.count}
              className={cn(
                "animate-pop rounded-full px-1.5 py-0.5 font-semibold tabular-nums",
                tab === t.key ? "bg-flame/[0.25] text-flame-light" : "bg-inset text-dim"
              )}
            >
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="py-20 text-center font-mono text-[12px] uppercase tracking-[0.1em] text-faint">
          Loading…
        </div>
      ) : tab === "empty" ? (
        <div className="space-y-2">
          {emptyApplications.length === 0 ? (
            <div className="py-16 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-faint">
              Every enabled application has candidates
            </div>
          ) : (
            emptyApplications.map((app) => (
              <Link
                key={app.id}
                href="/applications"
                className="flex items-center justify-between gap-3 rounded-md border border-edge-strong bg-card px-4 py-3 transition-colors hover:border-faint hover:bg-hover"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono text-[13px] font-semibold uppercase tracking-[0.04em] text-ink">
                    {app.company}
                  </p>
                  <p className="truncate text-xs text-dim">{app.role}</p>
                </div>
                <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.1em] text-info">
                  Run “Find people” →
                </span>
              </Link>
            ))
          )}
        </div>
      ) : active.length === 0 ? (
        <div className="py-16 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-faint">
          Nothing here right now
        </div>
      ) : (
        <div className="space-y-4">
          {active.map((c, i) => (
            <div key={c.id} className="animate-card" style={{ animationDelay: `${Math.min(i, 12) * 60}ms` }}>
              <ApplicationHeader app={c.application} />
              <CandidateCard candidate={c} onPatch={patchCandidate} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
