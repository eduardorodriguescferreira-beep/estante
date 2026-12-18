"use client";

import { useState, type ReactNode } from "react";
import { GENEROS, IDIOMAS, type Book, type BookInput, type Confianca, type Extraction } from "@/lib/types";

// Formulário de revisão/edição de um livro.
// Campos em que a IA teve pouca confiança aparecem destacados em amarelo.

export interface Draft {
  title: string;
  subtitle: string;
  authors: string[];
  publisher: string;
  year: string;
  isbn: string;
  language: string;
  genre: string;
  tags: string;
  series: string;
  pages: string;
  synopsis: string;
  shelf: string;
  position: string;
  notes: string;
}

export const emptyDraft: Draft = {
  title: "", subtitle: "", authors: [""], publisher: "", year: "", isbn: "", language: "Português",
  genre: "", tags: "", series: "", pages: "", synopsis: "", shelf: "", position: "", notes: "",
};

const s = (v: string | number | null | undefined) => (v === null || v === undefined ? "" : String(v));

export function draftFrom(b: Book | Extraction): Draft {
  return {
    title: b.title ?? "",
    subtitle: s(b.subtitle),
    authors: b.authors.length ? b.authors : [""],
    publisher: s(b.publisher),
    year: s(b.year),
    isbn: s(b.isbn),
    language: s(b.language),
    genre: s(b.genre),
    tags: b.tags.join(", "),
    series: s(b.series),
    pages: s(b.pages),
    synopsis: s(b.synopsis),
    shelf: "shelf" in b ? s(b.shelf) : "",
    position: "position" in b ? s(b.position) : "",
    notes: "notes" in b ? s(b.notes) : "",
  };
}

export function draftToInput(d: Draft): BookInput {
  const n = (v: string) => (v.trim() === "" ? null : parseInt(v, 10) || null);
  const t = (v: string) => (v.trim() === "" ? null : v.trim());
  return {
    title: d.title.trim(),
    subtitle: t(d.subtitle),
    authors: d.authors.map((a) => a.trim()).filter(Boolean),
    publisher: t(d.publisher),
    year: n(d.year),
    isbn: t(d.isbn),
    language: t(d.language),
    genre: t(d.genre),
    tags: d.tags.split(",").map((x) => x.trim()).filter(Boolean),
    series: t(d.series),
    pages: n(d.pages),
    synopsis: t(d.synopsis),
    shelf: t(d.shelf),
    position: n(d.position),
    notes: t(d.notes),
  };
}

type ConfMap = Partial<Record<"title" | "authors" | "publisher" | "genre", Confianca>>;

function Campo({ label, conf, children }: { label: string; conf?: Confianca; children: ReactNode }) {
  const duvida = conf === "baixa" || conf === "media";
  return (
    <div className={duvida ? "rounded-xl bg-amber-50 p-2 ring-1 ring-amber-300" : ""}>
      <label className="rotulo">
        {label}
        {duvida && <span className="ml-2 normal-case tracking-normal text-amber-700">· confira</span>}
      </label>
      {children}
    </div>
  );
}

export function BookForm({
  value,
  onChange,
  confidence = {},
  showLocation = true,
}: {
  value: Draft;
  onChange: (d: Draft) => void;
  confidence?: ConfMap;
  showLocation?: boolean;
}) {
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => onChange({ ...value, [k]: v });
  const [mais, setMais] = useState(false);
  const generos = value.genre && !GENEROS.includes(value.genre as never) ? [value.genre, ...GENEROS] : GENEROS;

  return (
    <div className="space-y-4">
      <Campo label="Título" conf={confidence.title}>
        <input className="campo font-serif text-lg" value={value.title} onChange={(e) => set("title", e.target.value)} required />
      </Campo>

      <Campo label={value.authors.length > 1 ? "Autores" : "Autor"} conf={confidence.authors}>
        <div className="space-y-2">
          {value.authors.map((a, i) => (
            <div key={i} className="flex gap-2">
              <input
                className="campo"
                value={a}
                placeholder="Nome completo"
                onChange={(e) => set("authors", value.authors.map((x, j) => (j === i ? e.target.value : x)))}
              />
              {value.authors.length > 1 && (
                <button
                  type="button"
                  aria-label="Remover autor"
                  className="rounded-xl px-3 text-stone-400"
                  onClick={() => set("authors", value.authors.filter((_, j) => j !== i))}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          <button type="button" className="text-sm font-medium text-couro" onClick={() => set("authors", [...value.authors, ""])}>
            + outro autor
          </button>
        </div>
      </Campo>

      <Campo label="Editora" conf={confidence.publisher}>
        <input className="campo" value={value.publisher} onChange={(e) => set("publisher", e.target.value)} />
      </Campo>

      <Campo label="Gênero" conf={confidence.genre}>
        <select className="campo" value={value.genre} onChange={(e) => set("genre", e.target.value)}>
          <option value="">— escolha —</option>
          {generos.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
      </Campo>

      <Campo label="Idioma">
        <div className="-mx-1 flex flex-wrap gap-2 px-1">
          {IDIOMAS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => set("language", l)}
              className={`chip ${value.language === l ? "border-couro bg-couro text-white" : "border-stone-300 bg-white"}`}
            >
              {l}
            </button>
          ))}
        </div>
      </Campo>

      <div className="grid grid-cols-2 gap-3">
        <Campo label="Ano">
          <input className="campo" inputMode="numeric" value={value.year} onChange={(e) => set("year", e.target.value.replace(/\D/g, ""))} />
        </Campo>
        <Campo label="ISBN">
          <input className="campo" inputMode="numeric" value={value.isbn} onChange={(e) => set("isbn", e.target.value)} />
        </Campo>
      </div>

      {showLocation && (
        <div className="grid grid-cols-[1fr_6rem] gap-3">
          <Campo label="Prateleira">
            <input className="campo" value={value.shelf} placeholder="ex.: Sala, P3" onChange={(e) => set("shelf", e.target.value)} />
          </Campo>
          <Campo label="Posição">
            <input className="campo" inputMode="numeric" value={value.position} onChange={(e) => set("position", e.target.value.replace(/\D/g, ""))} />
          </Campo>
        </div>
      )}

      {!mais ? (
        <button type="button" className="text-sm font-medium text-couro" onClick={() => setMais(true)}>
          Mostrar mais campos (subtítulo, série, sinopse…)
        </button>
      ) : (
        <div className="space-y-4">
          <Campo label="Subtítulo">
            <input className="campo" value={value.subtitle} onChange={(e) => set("subtitle", e.target.value)} />
          </Campo>
          <div className="grid grid-cols-[1fr_6rem] gap-3">
            <Campo label="Série / coleção">
              <input className="campo" value={value.series} onChange={(e) => set("series", e.target.value)} />
            </Campo>
            <Campo label="Páginas">
              <input className="campo" inputMode="numeric" value={value.pages} onChange={(e) => set("pages", e.target.value.replace(/\D/g, ""))} />
            </Campo>
          </div>
          <Campo label="Palavras-chave (separe por vírgula)">
            <input className="campo" value={value.tags} onChange={(e) => set("tags", e.target.value)} />
          </Campo>
          <Campo label="Sinopse">
            <textarea className="campo min-h-24" value={value.synopsis} onChange={(e) => set("synopsis", e.target.value)} />
          </Campo>
          <Campo label="Anotações (emprestado, autografado…)">
            <textarea className="campo min-h-20" value={value.notes} onChange={(e) => set("notes", e.target.value)} />
          </Campo>
        </div>
      )}
    </div>
  );
}
