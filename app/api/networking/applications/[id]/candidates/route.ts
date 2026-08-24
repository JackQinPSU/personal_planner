import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toCandidateDTO } from "@/lib/networking/serialize";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const candidates = await prisma.candidate.findMany({
    where: { applicationId: id },
    orderBy: [{ status: "asc" }, { score: "desc" }],
  });
  return NextResponse.json(candidates.map(toCandidateDTO));
}
