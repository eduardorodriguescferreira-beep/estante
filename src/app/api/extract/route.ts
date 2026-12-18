import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { enrichWithGoogleBooks, extractBook } from "@/lib/extract";
import { findDuplicates } from "@/lib/db";
import type { ExtractResponse } from "@/lib/types";

export const maxDuration = 60;

// Recebe { images: ["data:image/jpeg;base64,...", ...] } e devolve os dados lidos.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { images?: string[] } | null;
  const images = (body?.images ?? [])
    .map((url) => /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(url))
    .filter((m): m is RegExpExecArray => m !== null)
    .slice(0, 3)
    .map((m) => ({ mediaType: m[1] as "image/jpeg" | "image/png" | "image/webp", data: m[2] }));

  if (images.length === 0) {
    return NextResponse.json({ error: "Envie pelo menos uma foto." }, { status: 400 });
  }

  try {
    const extraction = await enrichWithGoogleBooks(await extractBook(images));
    const duplicates = extraction.title ? await findDuplicates(extraction.isbn, extraction.title) : [];
    return NextResponse.json({ extraction, duplicates } satisfies ExtractResponse);
  } catch (error) {
    console.error("Falha na leitura das fotos", error);
    let message = error instanceof Error ? error.message : "Erro desconhecido";
    if (error instanceof Anthropic.AuthenticationError) {
      message = "Chave da IA (ANTHROPIC_API_KEY) inválida ou ausente.";
    } else if (error instanceof Anthropic.RateLimitError) {
      message = "Muitas leituras seguidas. Espere alguns segundos e tente de novo.";
    } else if (error instanceof Anthropic.APIError) {
      message = `Erro da IA (${error.status}). Tente de novo.`;
    }
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
