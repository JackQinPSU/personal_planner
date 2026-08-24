import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { eventCreateSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const events = await prisma.event.findMany({
    where:
      from && to
        ? {
            startDate: { lte: new Date(to) },
            endDate: { gte: new Date(from) },
          }
        : undefined,
    include: { category: true },
    orderBy: { startDate: "asc" },
  });
  return NextResponse.json(events);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = eventCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { startDate, endDate, ...rest } = parsed.data;
  const event = await prisma.event.create({
    data: {
      ...rest,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
    },
    include: { category: true },
  });
  return NextResponse.json(event, { status: 201 });
}
