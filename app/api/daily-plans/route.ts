import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parsePillarList } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const plans = await prisma.dailyPlan.findMany({
    where:
      from && to
        ? {
            date: { gte: new Date(from), lte: new Date(to) },
          }
        : undefined,
    orderBy: { date: "desc" },
  });
  return NextResponse.json(
    plans.map((p) => ({ ...p, maintenancePillars: parsePillarList(p.maintenancePillars) }))
  );
}
