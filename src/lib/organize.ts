import type { Book } from "./types";

// Regras de ordenação e agrupamento usadas na Biblioteca e na tela Organizar.

const SUFIXOS = new Set(["jr", "jr.", "júnior", "junior", "filho", "neto", "sobrinho", "ii", "iii"]);

/** Chave para ordenar autores pelo último sobrenome (padrão de biblioteca brasileira).
 *  Ex.: "Machado de Assis" -> "Assis, Machado de"; "Ignácio de Loyola Brandão" -> "Brandão, Ignácio de Loyola". */
export function authorSortKey(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) return name.trim();
  let lastIdx = parts.length - 1;
  if (SUFIXOS.has(parts[lastIdx].toLowerCase()) && lastIdx > 0) lastIdx--;
  const last = parts.slice(lastIdx).join(" ");
  const first = parts.slice(0, lastIdx).join(" ");
  return `${last}, ${first}`;
}

const collator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });

/** Remove artigos iniciais para ordenar ("O Hobbit" fica no H). */
export function titleSortKey(title: string): string {
  return title.replace(/^(o|a|os|as|um|uma|the|an?|el|la|los|las|le|les|il|lo)\s+/i, "").trim();
}

export type Criterio = "genre" | "language" | "author" | "publisher" | "series" | "year" | "title" | "shelf" | "status";

export const CRITERIOS: { value: Criterio; label: string }[] = [
  { value: "genre", label: "Gênero" },
  { value: "author", label: "Autor (sobrenome)" },
  { value: "language", label: "Idioma" },
  { value: "publisher", label: "Editora" },
  { value: "series", label: "Série / coleção" },
  { value: "year", label: "Ano" },
  { value: "title", label: "Título" },
  { value: "shelf", label: "Prateleira" },
  { value: "status", label: "Revisão" },
];

/** Valor usado para ORDENAR por um critério. */
export function sortValue(book: Book, c: Criterio): string {
  switch (c) {
    case "author":
      return book.authors[0] ? authorSortKey(book.authors[0]) : "\uffff";
    case "title":
      return titleSortKey(book.title);
    case "year":
      return book.year ? String(book.year).padStart(4, "0") : "\uffff";
    case "series":
      return book.series ?? "\uffff";
    default:
      return (book[c] as string | null) ?? "\uffff"; // vazios vão para o fim
  }
}

/** Rótulo do GRUPO de um livro para um critério (ex.: na Biblioteca). */
export function groupLabel(book: Book, c: Criterio): string {
  switch (c) {
    case "author":
      return book.authors[0] ? authorSortKey(book.authors[0]) : "Sem autor";
    case "title": {
      const ch = titleSortKey(book.title).charAt(0).toUpperCase();
      return ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "") || "#";
    }
    case "year":
      return book.year ? `${Math.floor(book.year / 10) * 10}s` : "Sem ano";
    case "status":
      return book.status === "confirmado" ? "Confirmados" : "A revisar";
    case "shelf":
      return book.shelf ?? "Sem prateleira";
    case "genre":
      return book.genre ?? "Sem gênero";
    case "language":
      return book.language ?? "Sem idioma";
    case "publisher":
      return book.publisher ?? "Sem editora";
    case "series":
      return book.series ?? "Sem série";
  }
}

export function sortBooks(books: Book[], criterios: Criterio[]): Book[] {
  const keys = [...criterios, "author", "series", "year", "title"] as Criterio[];
  return [...books].sort((a, b) => {
    for (const k of keys) {
      const r = collator.compare(sortValue(a, k), sortValue(b, k));
      if (r !== 0) return r;
    }
    return 0;
  });
}

export function groupBooks(books: Book[], by: Criterio): { label: string; books: Book[] }[] {
  const sorted = sortBooks(books, [by]);
  const groups: { label: string; books: Book[] }[] = [];
  for (const b of sorted) {
    const label = groupLabel(b, by);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.books.push(b);
    else groups.push({ label, books: [b] });
  }
  return groups;
}

export interface PlanoPrateleira {
  nome: string;
  livros: { book: Book; grupo: string; novoGrupo: boolean }[];
}

/**
 * Distribui os livros pelas prateleiras na ordem escolhida.
 * - porPrateleira: quantos livros cabem (aprox.) em cada prateleira.
 * - quebrarPorGrupo: começa prateleira nova quando muda o 1º critério (ex.: gênero),
 *   desde que a prateleira atual já esteja pelo menos pela metade.
 */
export function planejarEstante(
  books: Book[],
  criterios: Criterio[],
  porPrateleira: number,
  quebrarPorGrupo: boolean,
  prefixo = "Prateleira",
): PlanoPrateleira[] {
  const ordenados = sortBooks(books, criterios);
  const cap = Math.max(1, Math.floor(porPrateleira));
  const plano: PlanoPrateleira[] = [];
  let atual: PlanoPrateleira | null = null;
  let grupoAnterior: string | null = null;

  for (const book of ordenados) {
    const grupo = criterios[0] ? groupLabel(book, criterios[0]) : "";
    const mudouGrupo = grupo !== grupoAnterior;
    const cheia = atual !== null && atual.livros.length >= cap;
    const quebra = quebrarPorGrupo && mudouGrupo && atual !== null && atual.livros.length >= cap / 2;
    if (atual === null || cheia || quebra) {
      atual = { nome: `${prefixo} ${plano.length + 1}`, livros: [] };
      plano.push(atual);
    }
    atual.livros.push({ book, grupo, novoGrupo: mudouGrupo });
    grupoAnterior = grupo;
  }
  return plano;
}

/** Busca simples sem acento e sem diferenciar maiúsculas. */
export function normalizar(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function matchesSearch(book: Book, q: string) {
  if (!q.trim()) return true;
  const hay = normalizar(
    [book.title, book.subtitle, ...book.authors, book.publisher, book.series, book.isbn, ...book.tags, book.genre]
      .filter(Boolean)
      .join(" "),
  );
  return normalizar(q)
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}
