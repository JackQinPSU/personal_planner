import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { applicationCreateSchema } from "@/lib/validation";

export async function GET() {
  const applications = await prisma.application.findMany({
    orderBy: { appliedDate: "desc" },
  });
  return NextResponse.json(applications);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = applicationCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { appliedDate, ...rest } = parsed.data;
  const application = await prisma.application.create({
    data: { ...rest, appliedDate: new Date(appliedDate) },
  });
  return NextResponse.json(application, { status: 201 });
}
