import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { contactCreateSchema } from "@/lib/validation";

// Touches come back unordered: lib/contacts.ts owns their order, including ties.
export async function GET() {
  const contacts = await prisma.contact.findMany({
    where: { archivedAt: null },
    include: { touches: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(contacts);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = contactCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const contact = await prisma.contact.create({
    data: parsed.data,
    include: { touches: true },
  });
  return NextResponse.json(contact, { status: 201 });
}
