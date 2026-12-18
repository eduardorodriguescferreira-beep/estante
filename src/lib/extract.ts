import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { GENEROS, IDIOMAS, type Extraction } from "./types";

// Lê as fotos da capa/contracapa com o Claude e devolve os dados do livro.
// A chave fica na variável de ambiente ANTHROPIC_API_KEY (configure na Vercel).

const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

const confianca = z.enum(["alta", "media", "baixa"]);

const ExtractionSchema = z.object({
  title: z.string().describe("Título principal do livro, com maiúsculas normais (não tudo em caixa alta)."),
  subtitle: z.string().nullable(),
  authors: z.array(z.string()).describe("Nomes completos dos autores, na ordem da capa. Sem tradutores/ilustradores."),
  publisher: z.string().nullable().describe("Editora (ex.: Companhia das Letras, Penguin)."),
  year: z.number().int().nullable().describe("Ano desta edição, se aparecer."),
  isbn: z.string().nullable().describe("ISBN-13 (ou ISBN-10) só com dígitos, lido do código de barras ou do texto."),
  language: z.enum(IDIOMAS).nullable().describe("Idioma em que o livro está escrito (o desta edição)."),
  genre: z.enum(GENEROS).nullable().describe("O gênero da lista que melhor descreve o livro."),
  tags: z.array(z.string()).describe("Até 4 palavras-chave curtas em português (temas, época, movimento)."),
  series: z.string().nullable().describe("Série ou coleção com número, se houver (ex.: 'Duna #2', 'Coleção Vaga-Lume')."),
  pages: z.number().int().nullable(),
  synopsis: z.string().nullable().describe("Resumo de 1 a 2 frases, em português, baseado na contracapa."),
  confidence: z.object({
    title: confianca,
    authors: confianca,
    publisher: confianca,
    genre: confianca,
  }),
  observacoes: z
    .string()
    .nullable()
    .describe("Algo que a pessoa deve conferir (texto cortado, foto borrada, dúvida entre duas leituras). Null se tudo ok."),
});

const SYSTEM = `Você cataloga livros de uma biblioteca doméstica a partir de fotos tiradas com o celular.
Recebe a foto da capa e/ou da contracapa (às vezes também a lombada) e devolve os dados do livro.

Regras:
- Transcreva nomes e títulos exatamente como impressos, com acentuação correta, mas em caixa normal
  (ex.: "CEM ANOS DE SOLIDÃO" -> "Cem anos de solidão"; nomes próprios com inicial maiúscula).
- Se o livro é uma tradução, o título é o da edição fotografada, e o idioma é o desta edição.
- Use seu conhecimento sobre o livro/autor para completar o gênero e a editora quando a foto não deixar claro,
  mas marque a confiança como "media" ou "baixa" quando estiver deduzindo e não lendo.
- Não invente ISBN, ano ou número de páginas: se não estiver visível, devolva null.
- Confiança "alta" = leu claramente na foto; "media" = leitura parcial ou deduzida; "baixa" = chute.`;

export async function extractBook(images: { data: string; mediaType: "image/jpeg" | "image/png" | "image/webp" }[]) {
  const client = new Anthropic();

  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  images.forEach((img, i) => {
    content.push({ type: "text", text: i === 0 ? "Foto 1 (capa):" : `Foto ${i + 1} (contracapa ou lombada):` });
    content.push({ type: "image", source: { type: "base64", media_type: img.mediaType, data: img.data } });
  });
  content.push({ type: "text", text: "Extraia os dados deste livro." });

  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    system: SYSTEM,
    // Se o modelo recusar por algum motivo de política, a API tenta outro modelo automaticamente.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    // "low" deixa a leitura rápida; a tarefa é simples para o modelo.
    output_config: { effort: "low", format: betaZodOutputFormat(ExtractionSchema) },
    messages: [{ role: "user", content }],
  });

  if (response.stop_reason === "refusal") {
    throw new Error("A IA não conseguiu processar estas fotos. Tente outras fotos ou preencha à mão.");
  }
  if (!response.parsed_output) {
    throw new Error("Não consegui entender a resposta da IA. Tente de novo.");
  }
  return response.parsed_output as Extraction;
}

/** Completa campos vazios usando o Google Books (gratuito, sem chave) quando há ISBN. */
export async function enrichWithGoogleBooks(ex: Extraction): Promise<Extraction> {
  const isbn = ex.isbn?.replace(/[^0-9Xx]/g, "");
  if (!isbn || (isbn.length !== 10 && isbn.length !== 13)) return ex;
  try {
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`, {
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return ex;
    const json = (await res.json()) as {
      items?: { volumeInfo?: { publisher?: string; publishedDate?: string; pageCount?: number } }[];
    };
    const info = json.items?.[0]?.volumeInfo;
    if (!info) return ex;
    const year = info.publishedDate ? parseInt(info.publishedDate.slice(0, 4), 10) : NaN;
    return {
      ...ex,
      publisher: ex.publisher ?? info.publisher ?? null,
      year: ex.year ?? (Number.isFinite(year) ? year : null),
      pages: ex.pages ?? info.pageCount ?? null,
    };
  } catch {
    return ex; // sem internet / limite atingido: segue só com o que a IA leu
  }
}
