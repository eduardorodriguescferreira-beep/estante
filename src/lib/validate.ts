import type { BookInput, Status } from "./types";

// Limpa o que chega das telas antes de gravar no banco.

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

const str = (v: unknown, max = 500) => {
  if (v === null) return null;
  if (typeof v !== "string") return undefined;
  const t = v.trim().slice(0, max);
  return t === "" ? null : t;
};

const int = (v: unknown) => {
  if (v === null || v === "") return null;
  const n = typeof v === "number" ? v : typeof v === "string" ? parseInt(v, 10) : NaN;
  return Number.isInteger(n) ? n : undefined;
};

const list = (v: unknown) =>
  Array.isArray(v)
    ? v.filter((x): x is string => typeof x === "string").map((x) => x.trim()).filter(Boolean).slice(0, 20)
    : undefined;

export function cleanInput(raw: unknown): Partial<BookInput> {
  const r = (raw ?? {}) as Record<string, unknown>;
  const out: Partial<BookInput> = {
    subtitle: str(r.subtitle),
    authors: list(r.authors),
    publisher: str(r.publisher, 200),
    year: int(r.year),
    isbn: str(r.isbn, 20),
    language: str(r.language, 40),
    genre: str(r.genre, 80),
    tags: list(r.tags),
    series: str(r.series, 200),
    pages: int(r.pages),
    synopsis: str(r.synopsis, 2000),
    notes: str(r.notes, 2000),
    shelf: str(r.shelf, 60),
    position: int(r.position),
    added_by: str(r.added_by, 60),
    reviewed_by: str(r.reviewed_by, 60),
  };
  if (typeof r.title === "string") out.title = r.title.trim().slice(0, 300);
  if (r.status === "pendente" || r.status === "confirmado") out.status = r.status as Status;
  if (r.cover_thumb === null) out.cover_thumb = null;
  else if (typeof r.cover_thumb === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(r.cover_thumb)
    && r.cover_thumb.length < 400_000) {
    out.cover_thumb = r.cover_thumb;
  }
  return out;
}
