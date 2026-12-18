"use client";

import { BookCard } from "@/components/BookCard";
import { Shell } from "@/components/Shell";
import { useBooks } from "@/lib/client";

// Fila de livros que ainda precisam de uma conferida.
export default function RevisarPage() {
  const { books, error } = useBooks();
  const pendentes = (books ?? []).filter((b) => b.status === "pendente");

  return (
    <Shell title="Revisar" action={books && <span className="text-sm text-stone-500">{pendentes.length} pendentes</span>}>
      <p className="mb-3 text-sm text-stone-600">
        Livros salvos “para revisar depois”. Toque em um, confira os dados e aperte <b>Confirmar</b>.
      </p>
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {!books && !error && <p className="py-12 text-center text-stone-500">Carregando…</p>}
      {books && pendentes.length === 0 && (
        <p className="py-16 text-center font-serif text-lg text-stone-600">Tudo revisado. ✓</p>
      )}
      <div className="divide-y divide-stone-200/70">
        {pendentes.map((b) => (
          <BookCard key={b.id} book={b} />
        ))}
      </div>
    </Shell>
  );
}
