import { getCover } from "@/lib/db";
import { isUuid } from "@/lib/validate";

// Devolve a miniatura da capa como imagem (guardada no banco como data URL).
export async function GET(_req: Request, ctx: RouteContext<"/api/books/[id]/cover">) {
  const { id } = await ctx.params;
  const row = isUuid(id) ? await getCover(id) : null;
  const match = row?.cover ? /^data:(image\/[a-z]+);base64,(.+)$/.exec(row.cover) : null;
  if (!match) return new Response(null, { status: 404 });
  return new Response(Buffer.from(match[2], "base64"), {
    headers: {
      "Content-Type": match[1],
      // A URL leva ?v=<updated_at>, então dá para guardar em cache por bastante tempo.
      "Cache-Control": "private, max-age=604800, immutable",
    },
  });
}
