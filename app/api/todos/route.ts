import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { todoCreateSchema } from "@/lib/validation";

// Completed todos stay in the table but leave the board, so the default feed
// is open items only; `?done=1` is there for anything that wants the history.
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const includeDone = searchParams.get("done") === "1";

  const todos = await prisma.todo.findMany({
    where: includeDone ? undefined : { done: false },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(todos);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = todoCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const todo = await prisma.todo.create({ data: parsed.data });
  return NextResponse.json(todo, { status: 201 });
}
