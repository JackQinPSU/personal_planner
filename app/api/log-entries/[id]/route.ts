import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logEntryUpdateSchema } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const parsed = logEntryUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { date, startedAt, endedAt, ...rest } = parsed.data;
  // undefined = leave as is, null = clear, string = set
  const toDate = (v: string | null | undefined) => (v === undefined ? undefined : v && new Date(v));
  const entry = await prisma.logEntry.update({
    where: { id },
    data: {
      ...rest,
      ...(date ? { date: new Date(date) } : {}),
      startedAt: toDate(startedAt),
      endedAt: toDate(endedAt),
    },
  });
  return NextResponse.json(entry);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.logEntry.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
