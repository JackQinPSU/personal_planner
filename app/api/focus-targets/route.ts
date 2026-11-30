import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { focusTargetsUpdateSchema } from "@/lib/validation";

// Only *edited* targets are stored. The client layers whatever comes back over
// the 8 / 3 / 7 defaults (see resolveTargets), so an empty table is a valid,
// fully-initialized state rather than something to seed.
export async function GET() {
  const targets = await prisma.focusTarget.findMany();
  return NextResponse.json(targets);
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const parsed = focusTargetsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  await prisma.$transaction(
    parsed.data.targets.map((t) =>
      prisma.focusTarget.upsert({
        where: { focusArea: t.focusArea },
        create: { focusArea: t.focusArea, weeklyHours: t.weeklyHours },
        update: { weeklyHours: t.weeklyHours },
      })
    )
  );

  return NextResponse.json(await prisma.focusTarget.findMany());
}
