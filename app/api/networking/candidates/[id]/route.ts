import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { candidateUpdateSchema } from "@/lib/validation";
import { toCandidateDTO } from "@/lib/networking/serialize";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const parsed = candidateUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { status, ...rest } = parsed.data;

  // Stamp contacted/replied timestamps as their status is set (human action only).
  const timestamps: { contactedAt?: Date; repliedAt?: Date } = {};
  if (status === "CONTACTED") timestamps.contactedAt = new Date();
  if (status === "REPLIED") timestamps.repliedAt = new Date();

  const candidate = await prisma.candidate.update({
    where: { id },
    data: { ...rest, ...(status ? { status } : {}), ...timestamps },
  });
  return NextResponse.json(toCandidateDTO(candidate));
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.candidate.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
