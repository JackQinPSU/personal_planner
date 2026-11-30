"use client";

import { useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Pin, PinOff } from "lucide-react";
import { useTodos } from "@/lib/hooks";
import { Pillar } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { TodoList } from "@/components/dashboard/TodoList";
import { QuickLog } from "@/components/quick/QuickLog";
import { cn } from "@/lib/cn";

type Tab = "log" | "todo";

// Document Picture-in-Picture (Chrome/Edge 116+) is what makes the panel float
// above other apps. It isn't in TypeScript's DOM lib yet.
interface DocumentPictureInPicture {
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
}

function getDocumentPip(): DocumentPictureInPicture | null {
  return (window as unknown as { documentPictureInPicture?: DocumentPictureInPicture })
    .documentPictureInPicture ?? null;
}

const noopSubscribe = () => () => {};

// The PiP window starts as a blank document: carry the page's styles and root
// classes (fonts, theme) over so the panel renders exactly as it does here.
function mirrorStyles(target: Window) {
  for (const node of Array.from(document.head.querySelectorAll("style, link[rel='stylesheet']"))) {
    if (node instanceof HTMLLinkElement) {
      const link = target.document.createElement("link");
      link.rel = "stylesheet";
      link.href = node.href; // absolute — the PiP document has no useful base URL
      target.document.head.appendChild(link);
    } else {
      target.document.head.appendChild(node.cloneNode(true));
    }
  }
  target.document.documentElement.className = document.documentElement.className;
  target.document.body.className = "h-full";
  target.document.title = "Quick Log";
}

function QuickPanel({ pinned, onTogglePin }: { pinned: boolean; onTogglePin?: () => void }) {
  const [tab, setTab] = useState<Tab>("log");
  // Lives here rather than in QuickLog so a trip to the Todos tab keeps the day.
  const [date, setDate] = useState(() => new Date());

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-1 border-b border-edge-soft px-3 py-2">
        {(["log", "todo"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              "rounded px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors duration-150",
              tab === t
                ? "bg-flame/10 font-semibold text-flame-light shadow-[inset_0_0_0_1px_rgba(251,146,60,0.4)]"
                : "text-muted hover:bg-hover hover:text-ink"
            )}
          >
            {t === "log" ? "Log" : "Todos"}
          </button>
        ))}
        {onTogglePin && (
          <button
            type="button"
            onClick={onTogglePin}
            title={pinned ? "Unpin (back to normal window)" : "Pin on top of other windows"}
            className="ml-auto rounded p-1.5 text-muted transition-colors hover:bg-hover hover:text-ink"
          >
            {pinned ? <PinOff size={14} /> : <Pin size={14} />}
          </button>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {tab === "log" ? <QuickLog date={date} onDateChange={setDate} /> : <QuickTodos />}
      </div>
    </div>
  );
}

function QuickTodos() {
  const { todos, mutate } = useTodos();

  async function addTodo(data: { text: string; pillar: Pillar | null }) {
    await fetch("/api/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    await mutate();
  }

  async function completeTodo(id: string) {
    const res = await fetch(`/api/todos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: true }),
    });
    if (!res.ok) throw new Error("Failed to complete todo");
    await mutate();
  }

  async function deleteTodo(id: string) {
    await fetch(`/api/todos/${id}`, { method: "DELETE" });
    await mutate();
  }

  return <TodoList todos={todos} onAdd={addTodo} onComplete={completeTodo} onDelete={deleteTodo} />;
}

export default function QuickPage() {
  const [pipWindow, setPipWindow] = useState<Window | null>(null);
  // False on the server so the first client render matches the HTML.
  const canPin = useSyncExternalStore(
    noopSubscribe,
    () => getDocumentPip() !== null,
    () => false
  );

  async function togglePin() {
    if (pipWindow) {
      pipWindow.close();
      return;
    }
    const pip = getDocumentPip();
    if (!pip) return;
    const win = await pip.requestWindow({ width: window.innerWidth, height: window.innerHeight });
    mirrorStyles(win);
    win.addEventListener("pagehide", () => setPipWindow(null));
    setPipWindow(win);
  }

  if (pipWindow) {
    return (
      <>
        {createPortal(<QuickPanel pinned onTogglePin={togglePin} />, pipWindow.document.body)}
        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-dim">
            Pinned on top
          </p>
          <Button size="sm" onClick={togglePin}>
            Unpin
          </Button>
        </div>
      </>
    );
  }

  return (
    <QuickPanel
      pinned={false}
      onTogglePin={canPin ? togglePin : undefined}
    />
  );
}
