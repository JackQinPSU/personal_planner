import { ApplicationDTO, statusMeta } from "@/lib/types";

const IN_PROGRESS = new Set(["APPLIED", "OA", "ROUND1", "ROUND2", "FINAL"]);
const CLOSED_OUT = new Set(["REJECTED", "WITHDRAWN", "GHOSTED"]);

export function StatsCards({ applications }: { applications: ApplicationDTO[] }) {
  const total = applications.length;
  const inProgress = applications.filter((a) => IN_PROGRESS.has(a.status)).length;
  const offers = applications.filter((a) => a.status === "OFFER" || a.status === "ACCEPTED").length;
  const closedOut = applications.filter((a) => CLOSED_OUT.has(a.status)).length;

  const cards = [
    { label: "Total Applications", value: total, accent: "#3f4250", delay: 0 },
    { label: "In Progress", value: inProgress, accent: "#60a5fa", delay: 60 },
    { label: "Offers", value: offers, accent: "#4ade80", delay: 120 },
    { label: "Closed Out", value: closedOut, accent: "#3f4250", delay: 180 },
  ];

  const byStatus = ["OA", "ROUND1", "ROUND2", "FINAL"].map((s) => ({
    status: s,
    count: applications.filter((a) => a.status === s).length,
  }));

  return (
    <div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className="animate-enter relative overflow-hidden rounded-[5px] border border-edge-strong bg-card p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition-[border-color,background,transform] duration-200 hover:-translate-y-[3px] hover:border-faint hover:bg-hover-strong"
            style={{ animationDelay: `${c.delay}ms` }}
          >
            <p
              key={c.value}
              className="animate-pop font-mono text-[30px] font-semibold leading-[1.05] tabular-nums text-ink"
            >
              {c.value}
            </p>
            <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-dim">
              {c.label}
            </p>
            <span
              className="absolute right-0 top-0 bottom-0 w-[3px]"
              style={{ background: c.accent }}
            />
          </div>
        ))}
      </div>
      {total > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {byStatus
            .filter((s) => s.count > 0)
            .map((s) => {
              const meta = statusMeta(s.status as ApplicationDTO["status"]);
              return (
                <span
                  key={s.status}
                  className="inline-flex items-center gap-1.5 rounded border border-edge-strong bg-inset px-2.5 py-[5px] font-mono text-[10px] font-medium uppercase tracking-[0.1em]"
                  style={{ color: meta.color }}
                >
                  <span
                    className="h-[5px] w-[5px] rounded-sm"
                    style={{ background: meta.color, boxShadow: `0 0 7px ${meta.color}` }}
                  />
                  {s.count} {meta.label}
                </span>
              );
            })}
        </div>
      )}
    </div>
  );
}
