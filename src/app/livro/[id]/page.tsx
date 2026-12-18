"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Cover } from "@/components/BookCard";
import { BookForm, draftFrom, draftToInput, type Draft } from "@/components/BookForm";
import { Shell } from "@/components/Shell";
import { api, useUserName } from "@/lib/client";
import { forThumbnail } from "@/lib/image";
import type { Book } from "@/lib/types";

// Detalhe/edição de um livro, com botão de Confirmar para a revisão.
export default function LivroPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const user = useUserName();
  const [book, setBook] = useState<Book | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const novaCapa = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.getBook(id).then(
      (b) => { setBook(b); setDraft(draftFrom(b)); },
      (e: Error) => setErro(e.message),
    );
  }, [id]);

  const salvar = async (confirmar: boolean) => {
    if (!draft) return;
    const input = draftToInput(draft);
    if (!input.title) return setErro("Preencha o título.");
    setSalvando(true);
    setErro(null);
    try {
      const b = await api.updateBook(id, {
        ...input,
        ...(confirmar ? { status: "confirmado" as const, reviewed_by: user } : {}),
      });
      setBook(b);
      setDraft(draftFrom(b));
      if (confirmar) router.push("/revisar");
      else setAviso("Alterações salvas.");
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setSalvando(false);
    }
  };

  const trocarCapa = async (file: File) => {
    try {
      setBook(await api.updateBook(id, { cover_thumb: await forThumbnail(file) }));
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    }
  };

  const excluir = async () => {
    if (!book || !confirm(`Excluir “${book.title}” do catálogo?`)) return;
    await api.deleteBook(id);
    router.push("/");
  };

  return (
    <Shell title="Livro" action={<Link href="/" className="text-sm text-couro">Voltar</Link>}>
      {erro && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{erro}</p>}
      {!book && !erro && <p className="py-12 text-center text-stone-500">Carregando…</p>}
      {book && draft && (
        <div className="space-y-4">
          <div className="flex gap-4">
            <button onClick={() => novaCapa.current?.click()} className="relative" aria-label="Trocar foto da capa">
              <Cover book={book} className="h-36 w-24" />
              <span className="absolute inset-x-0 bottom-0 rounded-b-md bg-black/50 py-0.5 text-center text-[10px] text-white">trocar</span>
            </button>
            <input ref={novaCapa} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && trocarCapa(e.target.files[0])} />
            <div className="min-w-0 space-y-1 text-sm text-stone-600">
              <p className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${book.status === "confirmado" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                {book.status === "confirmado" ? "Confirmado" : "A revisar"}
              </p>
              {book.added_by && <p>Cadastrado por {book.added_by}</p>}
              {book.reviewed_by && <p>Revisado por {book.reviewed_by}</p>}
              {book.shelf && <p className="font-semibold text-tinta">📍 {book.shelf}{book.position ? `, posição ${book.position}` : ""}</p>}
            </div>
          </div>

          {aviso && <p className="rounded-xl bg-emerald-50 p-2 text-sm text-emerald-800">{aviso}</p>}

          <BookForm value={draft} onChange={(d) => { setDraft(d); setAviso(null); }} />

          <div className="sticky bottom-20 z-10 -mx-4 space-y-2 border-t border-stone-200 bg-papel/95 px-4 py-3 backdrop-blur">
            {book.status === "pendente" ? (
              <button className="btn-primario w-full" disabled={salvando} onClick={() => salvar(true)}>
                ✓ Confirmar dados
              </button>
            ) : null}
            <button className={book.status === "pendente" ? "btn-secundario w-full py-2 text-sm" : "btn-primario w-full"} disabled={salvando} onClick={() => salvar(false)}>
              {salvando ? "Salvando…" : "Salvar alterações"}
            </button>
          </div>

          <button onClick={excluir} className="w-full py-3 text-sm text-red-700">Excluir livro</button>
        </div>
      )}
    </Shell>
  );
}
