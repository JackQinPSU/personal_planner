"use client";

import { ReactNode } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import { AddTouchForm, NewTouch } from "@/components/networking/AddTouchForm";
import { Badge, Dot } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import { ContactStanding, sortTouches } from "@/lib/contacts";
import { toLocalDate } from "@/lib/dateUtils";
import {
  ContactDTO,
  contactKindMeta,
  touchChannelMeta,
  touchDirectionMeta,
} from "@/lib/types";

function dayLabel(iso: string): string {
  return toLocalDate(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="mb-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-dim">
      {children}
    </h3>
  );
}

function StandingBadges({ standing }: { standing: ContactStanding }) {
  return (
    <>
      {standing.followUpDue && (
        <Badge color="#fbbf24" bg="rgba(251,191,36,.1)" border="rgba(251,191,36,.45)">
          <Dot color="#fbbf24" />
          Follow-up due
        </Badge>
      )}
      {standing.move === "YOURS" ? (
        <Badge color="#fb923c" bg="rgba(251,146,60,.1)" border="rgba(251,146,60,.45)">
          Your move
        </Badge>
      ) : (
        <Badge color="#8b90a0" bg="#0f1013" border="#3f4250">
          Waiting on them
        </Badge>
      )}
      {standing.replied ? (
        <Badge color="#4ade80" bg="rgba(74,222,128,.1)" border="rgba(74,222,128,.45)">
          Replied
        </Badge>
      ) : (
        <Badge color="#8b90a0" bg="#0f1013" border="#2a2c33">
          No reply yet
        </Badge>
      )}
    </>
  );
}

export function ContactCard({
  contact,
  standing,
  open,
  onToggle,
  onAddTouch,
}: {
  contact: ContactDTO;
  standing: ContactStanding;
  open: boolean;
  onToggle: () => void;
  onAddTouch: (data: NewTouch) => Promise<string | null>;
}) {
  const { last } = standing;
  const subtitle = [contact.company, contact.role].filter(Boolean).join(" · ");
  const panelId = `contact-${contact.id}`;

  return (
    <div
      className={cn(
        "rounded-md border bg-card transition-colors",
        open ? "border-faint" : "border-edge-strong hover:border-faint"
      )}
    >
      <div className="flex items-start">
        <button
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex min-w-0 flex-1 items-start gap-3 rounded-md px-[18px] py-3.5 text-left"
        >
          <ChevronDown
            size={15}
            className={cn("mt-0.5 text-faint transition-transform", !open && "-rotate-90")}
          />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline gap-x-2.5">
              <span className="text-[14px] font-semibold text-ink">{contact.name}</span>
              <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-dim">
                {contactKindMeta(contact.kind).label}
              </span>
            </span>
            {subtitle && (
              <span className="mt-0.5 block break-words text-[13px] text-muted">{subtitle}</span>
            )}
            <span className="mt-2 flex flex-wrap items-center gap-1.5">
              <StandingBadges standing={standing} />
              <span className="ml-1 text-[12px] text-muted">
                {last
                  ? `Last: ${touchDirectionMeta(last.direction).label.toLowerCase()} ${dayLabel(last.date)}`
                  : "No touches yet"}
                {contact.followUpOn && ` · Follow up on ${dayLabel(contact.followUpOn)}`}
              </span>
            </span>
          </span>
        </button>
        {contact.linkedinUrl && (
          <a
            href={contact.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${contact.name} on LinkedIn (opens in a new tab)`}
            className="mr-2 mt-1.5 inline-flex shrink-0 items-center gap-1.5 rounded px-2.5 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-info transition-colors hover:bg-hover hover:text-info-light"
          >
            LinkedIn
            <ExternalLink size={12} />
          </a>
        )}
      </div>

      {open && (
        <div id={panelId} className="space-y-5 border-t border-edge-mid px-[18px] py-4">
          <section>
            <SectionTitle>Notes</SectionTitle>
            {contact.notes ? (
              <p className="whitespace-pre-wrap break-words text-[13px] leading-[1.6] text-body">
                {contact.notes}
              </p>
            ) : (
              <p className="text-[13px] text-muted">No notes.</p>
            )}
          </section>

          <section>
            <SectionTitle>History</SectionTitle>
            {contact.touches.length === 0 ? (
              <p className="text-[13px] text-muted">
                Nothing logged yet. Add the first touch below.
              </p>
            ) : (
              <ol className="space-y-1.5">
                {sortTouches(contact.touches).map((t) => {
                  const meta = touchDirectionMeta(t.direction);
                  return (
                    <li key={t.id} className="rounded border border-edge-mid bg-inset px-3 py-2.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-[11px] tabular-nums text-muted">
                          {dayLabel(t.date)}
                        </span>
                        <Badge color={meta.color} bg={meta.bg} border={meta.border}>
                          {meta.label}
                        </Badge>
                        <span className="text-[12px] text-muted">
                          {touchChannelMeta(t.channel).label}
                        </span>
                      </div>
                      {t.note && (
                        <p className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-[1.6] text-body">
                          {t.note}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section>
            <SectionTitle>Add a touch</SectionTitle>
            <AddTouchForm onAdd={onAddTouch} />
          </section>
        </div>
      )}
    </div>
  );
}
