import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const ratings = await prisma.dayRating.findMany({
    where:
      from && to
        ? {
            date: { gte: new Date(from), lte: new Date(to) },
          }
        : undefined,
    orderBy: { date: "desc" },
  });
  return NextResponse.json(ratings);
}
