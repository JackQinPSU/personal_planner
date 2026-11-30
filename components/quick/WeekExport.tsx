"use client";

import { MouseEvent, useState } from "react";
import { Copy, Download } from "lucide-react";
import { getWeekDays } from "@/lib/dateUtils";
import { LogEntryDTO } from "@/lib/types";
import { buildWeeklyReport } from "@/lib/weeklyReport";

// Fixed locale, like the report itself. The page is prerendered on the server,
// whose locale can differ from the browser's, and a mismatch breaks hydration.
function rangeLabel(date: Date): string {
  const days = getWeekDays(date);
  const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${fmt(days[0])} – ${fmt(days[6])}, ${days[6].getFullYear()}`;
}

// Exports the week containing the day being viewed (Sun–Sat, like the rest of
// the app) as Markdown, for pasting or uploading into an AI chat.
export function WeekExport({ entries, date }: { entries: LogEntryDTO[]; date: Date }) {
  const [status, setStatus] = useState("");

  function report() {
    return buildWeeklyReport(entries, getWeekDays(date));
  }

  // Uses the button's own window, which is the pinned window when pinned
  async function copy(e: MouseEvent<HTMLButtonElement>) {
    const win = e.currentTarget.ownerDocument.defaultView ?? window;
    try {
      await win.navigator.clipboard.writeText(report().markdown);
      setStatus("Copied");
    } catch {
      setStatus("Copy failed");
    }
  }

  function download(e: MouseEvent<HTMLButtonElement>) {
    const doc = e.currentTarget.ownerDocument;
    const { markdown, filename } = report();
    const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
    const a = doc.createElement("a");
    a.href = url;
    a.download = filename;
    doc.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatus("Downloaded");
  }

  const btn =
    "inline-flex items-center gap-1 rounded border border-edge-strong px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-muted transition-colors hover:border-faint hover:text-ink";

  return (
    <div className="rounded-md border border-edge-strong bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-dim">
            Week report
          </h3>
          <p className="mt-0.5 truncate font-mono text-[9px] uppercase tracking-[0.1em] text-faint">
            {status || rangeLabel(date)}
          </p>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <button type="button" onClick={copy} className={btn}>
            <Copy size={11} /> Copy
          </button>
          <button type="button" onClick={download} className={btn}>
            <Download size={11} /> .md
          </button>
        </div>
      </div>
    </div>
  );
}
