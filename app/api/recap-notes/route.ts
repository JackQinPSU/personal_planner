import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recapNoteUpsertSchema, recapPeriodEnum } from "@/lib/validation";

function periodStartDate(key: string): Date {
  return new Date(`${key.slice(0, 10)}T00:00:00.000Z`);
}

// The period-level note that is not tied to any one focus area: what changes
// next period.
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const period = recapPeriodEnum.safeParse(searchParams.get("period"));
  const start = searchParams.get("start");

  const notes = await prisma.recapNote.findMany({
    where:
      period.success && start
        ? { period: period.data, periodStart: periodStartDate(start) }
        : undefined,
    orderBy: { periodStart: "desc" },
  });
  return NextResponse.json(notes);
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const parsed = recapNoteUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { period, periodStart, nextPeriod } = parsed.data;
  const trimmed = nextPeriod?.trim();
  const data = { nextPeriod: trimmed && trimmed.length > 0 ? trimmed : null };

  const note = await prisma.recapNote.upsert({
    where: { period_periodStart: { period, periodStart: periodStartDate(periodStart) } },
    create: { period, periodStart: periodStartDate(periodStart), ...data },
    update: data,
  });

  return NextResponse.json(note);
}
