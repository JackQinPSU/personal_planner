"use client";

import { useMemo } from "react";
import { sankey, sankeyLinkHorizontal, SankeyNodeMinimal } from "d3-sankey";
import { ApplicationDTO } from "@/lib/types";
import { buildSankeyGraph, linkColor, nodeColor } from "@/lib/sankeyData";

const WIDTH = 900;
const HEIGHT = 460;

interface NodeExtra {
  id: string;
  label: string;
}
interface LinkExtra {
  value: number;
}

export function SankeyChart({ applications }: { applications: ApplicationDTO[] }) {
  const graph = useMemo(() => buildSankeyGraph(applications), [applications]);

  const layout = useMemo(() => {
    if (graph.nodes.length === 0 || graph.links.length === 0) return null;

    const generator = sankey<NodeExtra, LinkExtra>()
      .nodeId((d) => d.id)
      .nodeWidth(16)
      .nodePadding(28)
      .extent([
        [1, 10],
        [WIDTH - 1, HEIGHT - 10],
      ]);

    const { nodes, links } = generator({
      nodes: graph.nodes.map((n) => ({ id: n.id, label: n.label })),
      links: graph.links.map((l) => ({ source: l.source, target: l.target, value: l.value })),
    });

    return { nodes, links };
  }, [graph]);

  if (!layout) {
    return (
      <div className="flex h-[460px] items-center justify-center rounded-md border border-dashed border-edge-strong font-mono text-[12px] uppercase tracking-[0.1em] text-faint">
        Move applications past &quot;Applied&quot; to see the flow
      </div>
    );
  }

  const pathGen = sankeyLinkHorizontal<NodeExtra & SankeyNodeMinimal<NodeExtra, LinkExtra>, LinkExtra>();

  return (
    <div className="overflow-x-auto rounded-md border border-edge-strong bg-panel p-4">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width="100%" className="min-w-[720px]">
        <g>
          {layout.links.map((link, i) => {
            const target = link.target as SankeyNodeMinimal<NodeExtra, LinkExtra> & NodeExtra;
            const d = pathGen(link as never);
            return (
              <path
                key={i}
                d={d ?? undefined}
                fill="none"
                stroke={linkColor(target.id)}
                strokeOpacity={0.32}
                strokeWidth={Math.max(1, link.width ?? 1)}
              />
            );
          })}
        </g>
        <g>
          {layout.nodes.map((node, i) => {
            const x0 = node.x0 ?? 0;
            const x1 = node.x1 ?? 0;
            const y0 = node.y0 ?? 0;
            const y1 = node.y1 ?? 0;
            const isLeftHalf = x0 < WIDTH / 2;
            return (
              <g key={i}>
                <rect
                  x={x0}
                  y={y0}
                  width={x1 - x0}
                  height={Math.max(1, y1 - y0)}
                  rx={3}
                  fill={nodeColor(node.id)}
                />
                <text
                  x={isLeftHalf ? x1 + 8 : x0 - 8}
                  y={(y0 + y1) / 2}
                  dy="0.32em"
                  textAnchor={isLeftHalf ? "start" : "end"}
                  className="fill-body text-[12px] font-medium"
                  style={{ fontFamily: "var(--font-geist-mono), ui-monospace, monospace" }}
                >
                  {node.label} ({node.value})
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
