import { NextResponse } from "next/server";
import { setLocations } from "@/lib/db";
import { isUuid } from "@/lib/validate";

// Recebe [{ id, shelf, position }] e grava tudo de uma vez (tela Organizar).
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as unknown;
  if (!Array.isArray(body)) return NextResponse.json({ error: "Formato inválido" }, { status: 400 });
  const items = body
    .filter((it): it is { id: string; shelf: unknown; position: unknown } => isUuid(it?.id))
    .map((it) => ({
      id: it.id,
      shelf: typeof it.shelf === "string" && it.shelf.trim() ? it.shelf.trim().slice(0, 60) : null,
      position: Number.isInteger(it.position) ? (it.position as number) : null,
    }));
  await setLocations(items);
  return NextResponse.json({ ok: true, updated: items.length });
}
