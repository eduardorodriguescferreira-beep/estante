import { NextResponse } from "next/server";
import { deleteBook, getBook, updateBook } from "@/lib/db";
import { cleanInput, isUuid } from "@/lib/validate";

export async function GET(_req: Request, ctx: RouteContext<"/api/books/[id]">) {
  const { id } = await ctx.params;
  const book = isUuid(id) ? await getBook(id) : null;
  return book ? NextResponse.json(book) : NextResponse.json({ error: "Livro não encontrado" }, { status: 404 });
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/books/[id]">) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return NextResponse.json({ error: "Livro não encontrado" }, { status: 404 });
  const input = cleanInput(await request.json().catch(() => ({})));
  if (input.title === "") return NextResponse.json({ error: "O título é obrigatório." }, { status: 400 });
  const book = await updateBook(id, input);
  return book ? NextResponse.json(book) : NextResponse.json({ error: "Livro não encontrado" }, { status: 404 });
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/books/[id]">) {
  const { id } = await ctx.params;
  if (isUuid(id)) await deleteBook(id);
  return NextResponse.json({ ok: true });
}
