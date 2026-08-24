import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { dayRatingUpsertSchema } from "@/lib/validation";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ date: string }> }
) {
  const { date } = await params;
  const body = await req.json();
  const parsed = dayRatingUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const parsedDate = new Date(date);
  const rating = await prisma.dayRating.upsert({
    where: { date: parsedDate },
    update: parsed.data,
    create: { date: parsedDate, ...parsed.data },
  });
  return NextResponse.json(rating);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ date: string }> }
) {
  const { date } = await params;
  await prisma.dayRating.delete({ where: { date: new Date(date) } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
