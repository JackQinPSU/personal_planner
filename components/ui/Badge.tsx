import { ReactNode } from "react";

export function Badge({
  color,
  bg,
  border,
  children,
  className = "",
}: {
  color: string;
  bg: string;
  border?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] ${className}`}
      style={{ color, backgroundColor: bg, borderColor: border ?? "transparent" }}
    >
      {children}
    </span>
  );
}

export function Dot({ color, className = "" }: { color: string; className?: string }) {
  return (
    <span
      className={`inline-block h-[5px] w-[5px] shrink-0 rounded-sm ${className}`}
      style={{ backgroundColor: color, boxShadow: `0 0 7px ${color}` }}
    />
  );
}
