import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { touchCreateSchema } from "@/lib/validation";

// Logs a touch and returns the whole contact, since a new touch also clears the
// hand-set follow-up date (see Contact.followUpOn in the schema). One nested
// write, so the two can't come apart.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const parsed = touchCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const exists = await prisma.contact.findUnique({ where: { id }, select: { id: true } });
  if (!exists) {
    return NextResponse.json({ error: "Contact not found" }, { status: 404 });
  }
  const { date, ...rest } = parsed.data;
  const contact = await prisma.contact.update({
    where: { id },
    data: {
      followUpOn: null,
      touches: { create: { ...rest, date: new Date(date) } },
    },
    include: { touches: true },
  });
  return NextResponse.json(contact, { status: 201 });
}
