"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ExternalLink, StickyNote, Trash2, Users } from "lucide-react";
import {
  ApplicationDTO,
  ApplicationStatus,
  PipelineStage,
  Priority,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  isTerminalStatus,
  stageForStatus,
} from "@/lib/types";
import { StatusBadge } from "@/components/applications/StatusBadge";
import { Select } from "@/components/ui/Select";
import { CandidateDrawer } from "@/components/networking/CandidateDrawer";
import { cn } from "@/lib/cn";

type SortKey = "company" | "role" | "appliedDate" | "status";

function SortHeader({
  label,
  sortableKey,
  sortKey,
  sortDir,
  onToggle,
}: {
  label: string;
  sortableKey: SortKey;
  sortKey: SortKey;
  sortDir: "asc" | "desc";
  onToggle: (key: SortKey) => void;
}) {
  const active = sortKey === sortableKey;
  const Icon = active ? (sortDir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  return (
    <button
      onClick={() => onToggle(sortableKey)}
      className={cn(
        "flex items-center gap-1 font-mono text-[9px] font-semibold uppercase tracking-[0.16em] transition-colors hover:text-ink",
        active ? "text-ink" : "text-dim"
      )}
    >
      {label}
      <Icon size={11} className={active ? "text-flame" : "opacity-50"} />
    </button>
  );
}

function EditableText({
  value,
  onSave,
  placeholder,
  className,
}: {
  value: string;
  onSave: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  if (editing) {
    return (
      <input
        autoFocus
        className="w-full min-w-0 rounded border border-flame bg-inset px-1.5 py-0.5 text-[13px] text-ink focus:outline-none focus:shadow-[0_0_0_3px_rgba(251,146,60,0.15)]"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          setEditing(false);
          if (draft !== value) onSave(draft);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            setDraft(value);
            setEditing(false);
          }
        }}
      />
    );
  }

  return (
    <button
      onClick={() => {
        setDraft(value);
        setEditing(true);
      }}
      className={cn(
        "w-full truncate rounded px-1.5 py-0.5 text-left transition-colors hover:bg-hover",
        !value && "text-faint",
        className
      )}
    >
      {value || placeholder}
    </button>
  );
}

export function ApplicationsTable({
  applications,
  onUpdate,
  onDelete,
}: {
  applications: ApplicationDTO[];
  onUpdate: (id: string, data: Partial<ApplicationDTO>) => void;
  onDelete: (id: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "ALL">("ALL");
  const [seasonFilter, setSeasonFilter] = useState<string>("ALL");
  const [sortKey, setSortKey] = useState<SortKey>("appliedDate");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [peopleFor, setPeopleFor] = useState<ApplicationDTO | null>(null);

  const seasons = useMemo(
    () =>
      Array.from(new Set(applications.map((a) => a.season).filter(Boolean))) as string[],
    [applications]
  );

  const rows = useMemo(() => {
    let filtered = applications;
    if (statusFilter !== "ALL") filtered = filtered.filter((a) => a.status === statusFilter);
    if (seasonFilter !== "ALL") filtered = filtered.filter((a) => a.season === seasonFilter);

    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "appliedDate") {
        cmp = new Date(a.appliedDate).getTime() - new Date(b.appliedDate).getTime();
      } else {
        cmp = String(a[sortKey]).localeCompare(String(b[sortKey]));
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return sorted;
  }, [applications, statusFilter, seasonFilter, sortKey, sortDir]);

  // Ending an application records where it exited: OA -> Rejected keeps OA as the
  // exit stage. Moving back into the pipeline clears it.
  function changeStatus(app: ApplicationDTO, status: ApplicationStatus) {
    if (!isTerminalStatus(status)) {
      onUpdate(app.id, { status, rejectedAtStage: null });
      return;
    }
    const rejectedAtStage = isTerminalStatus(app.status)
      ? app.rejectedAtStage ?? stageForStatus(app.status)
      : stageForStatus(app.status);
    onUpdate(app.id, { status, rejectedAtStage });
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Select
          className="w-auto"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ApplicationStatus | "ALL")}
        >
          <option value="ALL">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
        <Select
          className="w-auto"
          value={seasonFilter}
          onChange={(e) => setSeasonFilter(e.target.value)}
        >
          <option value="ALL">All seasons</option>
          {seasons.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <span className="ml-auto font-mono text-[10px] uppercase tracking-[0.1em] text-dim">
          {rows.length} application{rows.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="overflow-x-auto rounded-md border border-edge-strong bg-panel">
        <table className="w-full min-w-[900px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-edge-soft bg-card">
              <th className="px-3 py-2.5 text-left">
                <SortHeader
                  label="Company"
                  sortableKey="company"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onToggle={toggleSort}
                />
              </th>
              <th className="px-3 py-2.5 text-left">
                <SortHeader
                  label="Role"
                  sortableKey="role"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onToggle={toggleSort}
                />
              </th>
              <th className="px-3 py-2.5 text-left font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-dim">
                Location
              </th>
              <th className="px-3 py-2.5 text-left font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-dim">
                Season
              </th>
              <th className="px-3 py-2.5 text-left">
                <SortHeader
                  label="Applied"
                  sortableKey="appliedDate"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onToggle={toggleSort}
                />
              </th>
              <th className="px-3 py-2.5 text-left">
                <SortHeader
                  label="Status"
                  sortableKey="status"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onToggle={toggleSort}
                />
              </th>
              <th className="px-3 py-2.5 text-left font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-dim">
                Priority
              </th>
              <th className="w-10 px-3 py-2.5" />
              <th className="w-10 px-3 py-2.5" />
              <th className="w-10 px-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows.map((app, i) => (
              <tr
                key={app.id}
                className="animate-row border-b border-edge-faint text-body last:border-0 hover:bg-card"
                style={{ animationDelay: `${Math.min(i, 14) * 22}ms` }}
              >
                <td className="px-1.5 py-1 font-medium text-ink">
                  <EditableText
                    value={app.company}
                    onSave={(v) => onUpdate(app.id, { company: v })}
                  />
                </td>
                <td className="px-1.5 py-1 text-body">
                  <EditableText value={app.role} onSave={(v) => onUpdate(app.id, { role: v })} />
                </td>
                <td className="px-1.5 py-1 text-muted">
                  <EditableText
                    value={app.location ?? ""}
                    placeholder="—"
                    onSave={(v) => onUpdate(app.id, { location: v || null })}
                  />
                </td>
                <td className="px-1.5 py-1 text-muted">
                  <EditableText
                    value={app.season ?? ""}
                    placeholder="—"
                    onSave={(v) => onUpdate(app.id, { season: v || null })}
                  />
                </td>
                <td className="px-1.5 py-1 text-muted">
                  <input
                    type="date"
                    className="rounded bg-transparent px-1.5 py-0.5 font-mono text-[12px] text-body transition-colors hover:bg-hover focus:outline-none focus:ring-1 focus:ring-flame [color-scheme:dark]"
                    value={app.appliedDate.slice(0, 10)}
                    onChange={(e) => onUpdate(app.id, { appliedDate: e.target.value })}
                  />
                </td>
                <td className="px-1.5 py-1">
                  <StatusBadge
                    status={app.status}
                    rejectedAtStage={app.rejectedAtStage}
                    onChange={(status) => changeStatus(app, status)}
                    onStageChange={(rejectedAtStage: PipelineStage) =>
                      onUpdate(app.id, { rejectedAtStage })
                    }
                  />
                </td>
                <td className="px-1.5 py-1">
                  <Select
                    className="w-auto"
                    value={app.priority}
                    onChange={(e) => onUpdate(app.id, { priority: e.target.value as Priority })}
                  >
                    {PRIORITY_OPTIONS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </Select>
                </td>
                <td className="px-1.5 py-1 text-center">
                  <button
                    onClick={() => setPeopleFor(app)}
                    className="inline-flex text-ghost transition-colors hover:text-info"
                    title="Networking — find people at this company"
                  >
                    <Users size={14} />
                  </button>
                </td>
                <td className="px-1.5 py-1 text-center">
                  {app.url ? (
                    <a
                      href={app.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex text-ghost transition-colors hover:text-body"
                      title="Open job posting"
                    >
                      <ExternalLink size={14} />
                    </a>
                  ) : app.notes ? (
                    <span title={app.notes} className="inline-flex text-ghost">
                      <StickyNote size={14} />
                    </span>
                  ) : null}
                </td>
                <td className="px-1.5 py-1 text-center">
                  <button
                    onClick={() => {
                      if (confirm(`Delete application for ${app.company}?`)) onDelete(app.id);
                    }}
                    className="inline-flex text-ghost transition-colors hover:text-danger"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={10}
                  className="px-3 py-14 text-center font-mono text-[12px] uppercase tracking-[0.1em] text-faint"
                >
                  No applications yet — add your first one to get started
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <CandidateDrawer
        application={peopleFor}
        open={peopleFor !== null}
        onClose={() => setPeopleFor(null)}
      />
    </div>
  );
}
