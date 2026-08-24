import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runNetworkingPipeline } from "@/lib/networking/pipeline";
import { toCandidateDTO } from "@/lib/networking/serialize";

// Manual trigger — the only way the pipeline runs in the MVP. Nothing here sends
// any message; it only researches people and stores drafts for review.
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const result = await runNetworkingPipeline(id);
    const candidates = await prisma.candidate.findMany({
      where: { applicationId: id },
      orderBy: [{ status: "asc" }, { score: "desc" }],
    });
    return NextResponse.json({ result, candidates: candidates.map(toCandidateDTO) });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Pipeline failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
