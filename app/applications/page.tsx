"use client";

import { useState } from "react";
import { Plus, Table2, Waves } from "lucide-react";
import { useApplications } from "@/lib/hooks";
import { ApplicationsTable } from "@/components/applications/ApplicationsTable";
import { SankeyChart } from "@/components/applications/SankeyChart";
import { AddApplicationModal } from "@/components/applications/AddApplicationModal";
import { Button } from "@/components/ui/Button";
import { ApplicationDTO } from "@/lib/types";
import { cn } from "@/lib/cn";

export default function ApplicationsPage() {
  const { applications, isLoading, mutate } = useApplications();
  const [view, setView] = useState<"table" | "sankey">("table");
  const [addOpen, setAddOpen] = useState(false);

  async function handleCreate(data: Parameters<
    React.ComponentProps<typeof AddApplicationModal>["onCreate"]
  >[0]) {
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const created = await res.json();
    mutate([created, ...applications], { revalidate: false });
  }

  async function handleUpdate(id: string, data: Partial<ApplicationDTO>) {
    mutate(
      applications.map((a) => (a.id === id ? { ...a, ...data } : a)),
      { revalidate: false }
    );
    await fetch(`/api/applications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    mutate();
  }

  // One optimistic write for the whole batch; calling handleUpdate per row would
  // have each call overwrite the last one's optimistic state.
  async function handleBulkUpdate(updates: { id: string; data: Partial<ApplicationDTO> }[]) {
    const byId = new Map(updates.map((u) => [u.id, u.data]));
    mutate(
      applications.map((a) => (byId.has(a.id) ? { ...a, ...byId.get(a.id) } : a)),
      { revalidate: false }
    );
    await Promise.all(
      updates.map(({ id, data }) =>
        fetch(`/api/applications/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        })
      )
    );
    mutate();
  }

  async function handleDelete(id: string) {
    mutate(
      applications.filter((a) => a.id !== id),
      { revalidate: false }
    );
    await fetch(`/api/applications/${id}`, { method: "DELETE" });
    mutate();
  }

  return (
    <div className="mx-auto max-w-6xl px-8 pb-24 pt-8">
      <div className="animate-enter mb-[18px] flex items-end justify-between gap-4">
        <div>
          <h1 className="font-mono text-[11px] font-semibold uppercase tracking-[0.26em] text-dim">
            Applications
          </h1>
          <p className="mt-1 font-mono text-[22px] font-semibold text-ink">
            {applications.length} TRACKED
          </p>
          <p className="mt-1 text-[13px] text-dim">
            Track every internship application through the pipeline.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus size={14} />
          Add Application
        </Button>
      </div>

      <div className="mb-5 inline-flex rounded border border-edge-strong bg-panel p-0.5">
        <button
          onClick={() => setView("table")}
          className={cn(
            "flex items-center gap-1.5 rounded-sm px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors",
            view === "table" ? "bg-flame text-panel" : "text-muted hover:text-ink"
          )}
        >
          <Table2 size={13} />
          Table
        </button>
        <button
          onClick={() => setView("sankey")}
          className={cn(
            "flex items-center gap-1.5 rounded-sm px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors",
            view === "sankey" ? "bg-flame text-panel" : "text-muted hover:text-ink"
          )}
        >
          <Waves size={13} />
          Flow
        </button>
      </div>

      {isLoading ? (
        <div className="py-20 text-center font-mono text-[12px] uppercase tracking-[0.1em] text-faint">
          Loading…
        </div>
      ) : view === "table" ? (
        <ApplicationsTable
          applications={applications}
          onUpdate={handleUpdate}
          onBulkUpdate={handleBulkUpdate}
          onDelete={handleDelete}
        />
      ) : (
        <SankeyChart applications={applications} />
      )}

      <AddApplicationModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onCreate={handleCreate}
      />
    </div>
  );
}
