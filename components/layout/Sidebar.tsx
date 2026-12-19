"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Table2,
  Users,
  NotebookPen,
  LayoutGrid,
  Trophy,
  SlidersHorizontal,
} from "lucide-react";
import { cn } from "@/lib/cn";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/applications", label: "Applications", icon: Table2 },
  { href: "/networking", label: "Networking", icon: Users },
  { href: "/ledger", label: "Ledger", icon: NotebookPen },
  { href: "/review", label: "Review", icon: LayoutGrid },
  { href: "/recap", label: "Recap", icon: Trophy },
  { href: "/settings", label: "Settings", icon: SlidersHorizontal },
];

export function Sidebar() {
  const pathname = usePathname();

  // The quick-log window is a bare floating panel, not a full app page.
  if (pathname.startsWith("/quick")) return null;

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-edge-soft bg-panel px-3 py-5">
      <div className="mb-[22px] px-2">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-dim">
          Internship
        </p>
        <p className="mt-0.5 font-mono text-sm font-semibold tracking-[0.08em] text-ink">
          PLANNER
        </p>
      </div>

      <nav className="flex flex-col gap-[3px]">
        {NAV.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex items-center gap-2.5 rounded px-2.5 py-[9px] font-mono text-[11px] uppercase tracking-[0.12em] transition-[background,color,transform] duration-150",
                active
                  ? "bg-flame/10 font-semibold text-flame-light shadow-[inset_0_0_0_1px_rgba(251,146,60,0.4)]"
                  : "font-medium text-muted hover:translate-x-0.5 hover:bg-hover hover:text-ink"
              )}
            >
              {active && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-sm bg-flame shadow-[0_0_10px_rgba(251,146,60,0.8)]" />
              )}
              <Icon size={15} strokeWidth={2} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto rounded-[5px] border border-edge-soft bg-inset p-[11px]">
        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-dim">Session</p>
        <p className="mt-1 flex items-center gap-1.5 font-mono text-xs font-semibold text-success">
          <span className="h-1.5 w-1.5 rounded-full bg-success shadow-[0_0_8px_#4ade80] animate-blink" />
          ARCADE MODE
        </p>
      </div>
    </aside>
  );
}
