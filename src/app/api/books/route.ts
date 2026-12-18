import { NextResponse } from "next/server";
import { createBook, listBooks } from "@/lib/db";
import { cleanInput } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await listBooks());
}

export async function POST(request: Request) {
  const input = cleanInput(await request.json().catch(() => ({})));
  if (!input.title) {
    return NextResponse.json({ error: "O título é obrigatório." }, { status: 400 });
  }
  return NextResponse.json(await createBook({ ...input, title: input.title }), { status: 201 });
}
