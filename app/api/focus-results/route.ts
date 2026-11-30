import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { focusResultUpsertSchema, recapPeriodEnum } from "@/lib/validation";

// Dates are stored the way every other date in this schema is: midnight of the
// calendar day, so `yyyy-MM-dd` round-trips through the ISO string unchanged.
function periodStartDate(key: string): Date {
  return new Date(`${key.slice(0, 10)}T00:00:00.000Z`);
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const period = recapPeriodEnum.safeParse(searchParams.get("period"));
  const start = searchParams.get("start");

  const results = await prisma.focusResult.findMany({
    where:
      period.success && start
        ? { period: period.data, periodStart: periodStartDate(start) }
        : undefined,
    orderBy: { periodStart: "desc" },
  });
  return NextResponse.json(results);
}

// Upsert by (period, periodStart, focusArea) — one short result per area per
// period, edited in place rather than appended to.
export async function PUT(req: NextRequest) {
  const body = await req.json();
  const parsed = focusResultUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { period, periodStart, focusArea, ...fields } = parsed.data;
  const trim = (v: string | null | undefined) => {
    const t = v?.trim();
    return t && t.length > 0 ? t : null;
  };
  const data = {
    deliverable: trim(fields.deliverable),
    blocker: trim(fields.blocker),
    nextAction: trim(fields.nextAction),
  };

  const result = await prisma.focusResult.upsert({
    where: {
      period_periodStart_focusArea: {
        period,
        periodStart: periodStartDate(periodStart),
        focusArea,
      },
    },
    create: { period, periodStart: periodStartDate(periodStart), focusArea, ...data },
    update: data,
  });

  return NextResponse.json(result);
}
