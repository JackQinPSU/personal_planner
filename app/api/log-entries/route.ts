import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logEntryCreateSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const entries = await prisma.logEntry.findMany({
    where:
      from && to
        ? {
            date: { gte: new Date(from), lte: new Date(to) },
          }
        : undefined,
    orderBy: { date: "desc" },
  });
  return NextResponse.json(entries);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = logEntryCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { date, startedAt, endedAt, ...rest } = parsed.data;
  const entry = await prisma.logEntry.create({
    data: {
      ...rest,
      date: new Date(date),
      startedAt: startedAt ? new Date(startedAt) : null,
      endedAt: endedAt ? new Date(endedAt) : null,
    },
  });
  return NextResponse.json(entry, { status: 201 });
}
