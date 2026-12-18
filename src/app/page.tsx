"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BookCard } from "@/components/BookCard";
import { Shell } from "@/components/Shell";
import { useBooks, useLocalState } from "@/lib/client";
import { CRITERIOS, groupBooks, matchesSearch, sortBooks, type Criterio } from "@/lib/organize";
import type { Book } from "@/lib/types";

// Biblioteca: busca, filtros e agrupamentos.

type Filtros = { genre: string; language: string; author: string; publisher: string; shelf: string; status: string };
const SEM_FILTRO: Filtros = { genre: "", language: "", author: "", publisher: "", shelf: "", status: "" };

function opcoes(books: Book[], pegar: (b: Book) => (string | null)[]) {
  const cont = new Map<string, number>();
  for (const b of books) for (const v of pegar(b)) if (v) cont.set(v, (cont.get(v) ?? 0) + 1);
  return [...cont.entries()].sort((a, b) => a[0].localeCompare(b[0], "pt-BR"));
}

export default function BibliotecaPage() {
  const { books, error } = useBooks();
  const [busca, setBusca] = useState("");
  const [filtros, setFiltros] = useLocalState<Filtros>("estante_filtros", SEM_FILTRO);
  const [agrupar, setAgrupar] = useLocalState<Criterio | "">("estante_agrupar", "genre");
  const [abrirFiltros, setAbrirFiltros] = useState(false);

  const lista = useMemo(() => {
    if (!books) return [];
    return books.filter(
      (b) =>
        matchesSearch(b, busca) &&
        (!filtros.genre || b.genre === filtros.genre) &&
        (!filtros.language || b.language === filtros.language) &&
        (!filtros.author || b.authors.includes(filtros.author)) &&
        (!filtros.publisher || b.publisher === filtros.publisher) &&
        (!filtros.shelf || b.shelf === filtros.shelf) &&
        (!filtros.status || b.status === filtros.status),
    );
  }, [books, busca, filtros]);

  const grupos = useMemo(
    () => (agrupar ? groupBooks(lista, agrupar) : [{ label: "", books: sortBooks(lista, ["title"]) }]),
    [lista, agrupar],
  );

  const ativos = Object.values(filtros).filter(Boolean).length;
  const all = books ?? [];
  const selects: { key: keyof Filtros; label: string; options: [string, number][] }[] = [
    { key: "genre", label: "Gênero", options: opcoes(all, (b) => [b.genre]) },
    { key: "author", label: "Autor", options: opcoes(all, (b) => b.authors) },
    { key: "language", label: "Idioma", options: opcoes(all, (b) => [b.language]) },
    { key: "publisher", label: "Editora", options: opcoes(all, (b) => [b.publisher]) },
    { key: "shelf", label: "Prateleira", options: opcoes(all, (b) => [b.shelf]) },
    { key: "status", label: "Revisão", options: opcoes(all, (b) => [b.status]) },
  ];

  return (
    <Shell title="Biblioteca" action={books && <span className="text-sm text-stone-500">{books.length} livros</span>}>
      <div className="space-y-3">
        <input
          type="search"
          className="campo"
          placeholder="Buscar título, autor, editora, ISBN…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <div className="flex items-center gap-2">
          <button
            className={`chip ${ativos ? "border-couro bg-couro text-white" : "border-stone-300 bg-white"}`}
            onClick={() => setAbrirFiltros((v) => !v)}
          >
            Filtros{ativos ? ` (${ativos})` : ""}
          </button>
          <label className="ml-auto flex items-center gap-2 text-sm text-stone-600">
            Agrupar
            <select className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm" value={agrupar} onChange={(e) => setAgrupar(e.target.value as Criterio | "")}>
              <option value="">nada</option>
              {CRITERIOS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </label>
        </div>

        {abrirFiltros && (
          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-stone-200 bg-white p-3">
            {selects.map((s) => (
              <label key={s.key} className="text-xs text-stone-500">
                {s.label}
                <select
                  className="mt-0.5 w-full rounded-lg border border-stone-300 bg-white px-2 py-2 text-sm text-tinta"
                  value={filtros[s.key]}
                  onChange={(e) => setFiltros({ ...filtros, [s.key]: e.target.value })}
                >
                  <option value="">Todos</option>
                  {s.options.map(([v, n]) => (
                    <option key={v} value={v}>{v} ({n})</option>
                  ))}
                </select>
              </label>
            ))}
            {ativos > 0 && (
              <button className="col-span-2 py-1 text-sm font-medium text-couro" onClick={() => setFiltros(SEM_FILTRO)}>
                Limpar filtros
              </button>
            )}
          </div>
        )}
      </div>

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {!books && !error && <p className="py-12 text-center text-stone-500">Carregando…</p>}

      {books && books.length === 0 && (
        <div className="py-16 text-center">
          <p className="font-serif text-xl">A estante está vazia.</p>
          <Link href="/adicionar" className="btn-primario mt-4">Adicionar o primeiro livro</Link>
        </div>
      )}

      {books && books.length > 0 && lista.length === 0 && (
        <p className="py-12 text-center text-stone-500">Nenhum livro com esses filtros.</p>
      )}

      <div className="mt-4 space-y-5">
        {grupos.map((g) => (
          <section key={g.label}>
            {g.label && (
              <h2 className="sticky top-[60px] z-10 -mx-4 mb-1 bg-papel/95 px-4 py-1.5 text-sm font-semibold text-couro backdrop-blur">
                {g.label} <span className="font-normal text-stone-400">· {g.books.length}</span>
              </h2>
            )}
            <div className="divide-y divide-stone-200/70">
              {g.books.map((b) => (
                <BookCard key={b.id} book={b} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </Shell>
  );
}
