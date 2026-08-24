import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { todoUpdateSchema } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const parsed = todoUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { done, ...rest } = parsed.data;
  const todo = await prisma.todo.update({
    where: { id },
    // completedAt tracks the flag: set on the way in, cleared if it's reopened.
    data: { ...rest, ...(done === undefined ? {} : { done, completedAt: done ? new Date() : null }) },
  });
  return NextResponse.json(todo);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.todo.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
