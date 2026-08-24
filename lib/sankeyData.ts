import {
  ApplicationDTO,
  ApplicationStatus,
  PipelineStage,
  isTerminalStatus,
} from "@/lib/types";

const STAGE_ORDER: PipelineStage[] = ["APPLIED", "OA", "ROUND1", "ROUND2", "FINAL"];

export const NODE_LABELS: Record<string, string> = {
  APPLIED: "Applied",
  OA: "OA",
  ROUND1: "1st Round",
  ROUND2: "2nd Round",
  FINAL: "Final Round",
  OFFER: "Offer",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
  GHOSTED: "Ghosted",
};

const FORWARD_STATUSES: ApplicationStatus[] = [
  "APPLIED",
  "OA",
  "ROUND1",
  "ROUND2",
  "FINAL",
  "OFFER",
  "ACCEPTED",
];

function pathForApplication(app: ApplicationDTO): string[] {
  if (isTerminalStatus(app.status)) {
    const lastStage = app.rejectedAtStage ?? "APPLIED";
    const idx = STAGE_ORDER.indexOf(lastStage);
    return [...STAGE_ORDER.slice(0, idx + 1), app.status];
  }

  const idx = FORWARD_STATUSES.indexOf(app.status);
  if (idx <= 0) return [app.status];

  const stageCount = Math.min(idx + 1, STAGE_ORDER.length);
  const path: string[] = [...STAGE_ORDER.slice(0, stageCount)];
  if (idx >= 5) path.push("OFFER");
  if (idx >= 6) path.push("ACCEPTED");
  return path;
}

export interface SankeyGraphNode {
  id: string;
  label: string;
  value: number;
}

export interface SankeyGraphLink {
  source: string;
  target: string;
  value: number;
}

export function buildSankeyGraph(applications: ApplicationDTO[]): {
  nodes: SankeyGraphNode[];
  links: SankeyGraphLink[];
} {
  const linkMap = new Map<string, number>();
  const nodeIds = new Set<string>();

  for (const app of applications) {
    const path = pathForApplication(app);
    path.forEach((n) => nodeIds.add(n));
    for (let i = 0; i < path.length - 1; i++) {
      const key = `${path[i]}->${path[i + 1]}`;
      linkMap.set(key, (linkMap.get(key) ?? 0) + 1);
    }
  }

  const links: SankeyGraphLink[] = Array.from(linkMap.entries()).map(([key, value]) => {
    const [source, target] = key.split("->");
    return { source, target, value };
  });

  const outgoing = new Map<string, number>();
  const incoming = new Map<string, number>();
  for (const link of links) {
    outgoing.set(link.source, (outgoing.get(link.source) ?? 0) + link.value);
    incoming.set(link.target, (incoming.get(link.target) ?? 0) + link.value);
  }

  const linkedNodeIds = new Set<string>();
  links.forEach((l) => {
    linkedNodeIds.add(l.source);
    linkedNodeIds.add(l.target);
  });

  const nodes: SankeyGraphNode[] = Array.from(linkedNodeIds).map((id) => ({
    id,
    label: NODE_LABELS[id] ?? id,
    value: Math.max(outgoing.get(id) ?? 0, incoming.get(id) ?? 0),
  }));

  return { nodes, links };
}

export function nodeColor(id: string): string {
  if (id === "OFFER" || id === "ACCEPTED") return "#4ade80";
  if (id === "REJECTED") return "#f87171";
  if (id === "WITHDRAWN" || id === "GHOSTED") return "#a8a29e";
  if (id === "FINAL") return "#fb923c";
  if (id === "ROUND2") return "#22d3ee";
  if (id === "ROUND1") return "#60a5fa";
  if (id === "OA") return "#a78bfa";
  return "#8b90a0";
}

// Links take their destination node's color; the SVG applies the opacity.
export function linkColor(targetId: string): string {
  return nodeColor(targetId);
}
