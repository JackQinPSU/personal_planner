import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toCandidateDTO } from "@/lib/networking/serialize";

// Global networking inbox feed. Returns every candidate with a light application
// context attached, plus applications that have networking on but no candidates
// yet. All grouping (new / approved / follow-ups due / contacted / replied) is
// done client-side from this single payload. Read-only — nothing is ever sent.
export async function GET() {
  const [candidates, apps] = await Promise.all([
    prisma.candidate.findMany({
      orderBy: [{ score: "desc" }],
      include: {
        application: {
          select: { id: true, company: true, role: true, priority: true, status: true },
        },
      },
    }),
    prisma.application.findMany({
      where: { networkingEnabled: true },
      select: {
        id: true,
        company: true,
        role: true,
        priority: true,
        status: true,
        _count: { select: { candidates: true } },
      },
      orderBy: [{ priority: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  const inboxCandidates = candidates.map((c) => ({
    ...toCandidateDTO(c),
    application: c.application,
  }));

  // Applications with networking enabled but no researched candidates yet.
  const emptyApplications = apps
    .filter((a) => a._count.candidates === 0)
    .map((a) => ({
      id: a.id,
      company: a.company,
      role: a.role,
      priority: a.priority,
      status: a.status,
    }));

  return NextResponse.json({ candidates: inboxCandidates, emptyApplications });
}
