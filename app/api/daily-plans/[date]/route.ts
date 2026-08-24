import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { dailyPlanUpsertSchema } from "@/lib/validation";
import { parsePillarList, serializePillarList } from "@/lib/types";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ date: string }> }
) {
  const { date } = await params;
  const body = await req.json();
  const parsed = dailyPlanUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { maintenancePillars, ...rest } = parsed.data;
  const parsedDate = new Date(date);
  const data = { ...rest, maintenancePillars: serializePillarList(maintenancePillars) };
  const plan = await prisma.dailyPlan.upsert({
    where: { date: parsedDate },
    update: data,
    create: { date: parsedDate, ...data },
  });
  return NextResponse.json({ ...plan, maintenancePillars: parsePillarList(plan.maintenancePillars) });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ date: string }> }
) {
  const { date } = await params;
  await prisma.dailyPlan.delete({ where: { date: new Date(date) } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
