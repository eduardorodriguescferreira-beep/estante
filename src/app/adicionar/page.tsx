"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { BookForm, draftFrom, draftToInput, emptyDraft, type Draft } from "@/components/BookForm";
import { NameGate } from "@/components/NameGate";
import { Shell } from "@/components/Shell";
import { api, useUserName } from "@/lib/client";
import { forReading, forThumbnail } from "@/lib/image";
import type { ExtractResponse } from "@/lib/types";

// Fluxo rápido: foto da capa -> foto da contracapa -> IA lê -> revisão -> salvar -> próximo livro.

type Etapa = "fotos" | "lendo" | "revisao";

interface Foto {
  file: File;
  preview: string;
}

function SlotFoto({ titulo, foto, onPick, onClear }: { titulo: string; foto: Foto | null; onPick: (f: File) => void; onClear: () => void }) {
  const camera = useRef<HTMLInputElement>(null);
  const galeria = useRef<HTMLInputElement>(null);
  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) onPick(f);
    e.target.value = "";
  };
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-3">
      <p className="mb-2 text-sm font-semibold">{titulo}</p>
      {foto ? (
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element -- prévia local da foto */}
          <img src={foto.preview} alt={titulo} className="aspect-[3/4] w-full rounded-xl object-cover" />
          <button onClick={onClear} className="absolute right-2 top-2 rounded-full bg-black/60 px-3 py-1 text-sm text-white">
            Trocar
          </button>
        </div>
      ) : (
        <div className="grid gap-2">
          <button className="btn-primario aspect-[3/4] w-full flex-col text-lg" onClick={() => camera.current?.click()}>
            <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth={1.8}>
              <path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            Câmera
          </button>
          <button className="btn-secundario w-full py-2 text-sm" onClick={() => galeria.current?.click()}>
            Escolher da galeria
          </button>
        </div>
      )}
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={pick} />
      <input ref={galeria} type="file" accept="image/*" className="hidden" onChange={pick} />
    </div>
  );
}

export default function AdicionarPage() {
  const user = useUserName();
  const [etapa, setEtapa] = useState<Etapa>("fotos");
  const [capa, setCapa] = useState<Foto | null>(null);
  const [contracapa, setContracapa] = useState<Foto | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [leitura, setLeitura] = useState<ExtractResponse | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [ultimo, setUltimo] = useState<{ id: string; title: string } | null>(null);
  const [contador, setContador] = useState(0);

  const foto = (file: File): Foto => ({ file, preview: URL.createObjectURL(file) });

  const recomecar = () => {
    setCapa(null);
    setContracapa(null);
    setDraft(emptyDraft);
    setLeitura(null);
    setErro(null);
    setEtapa("fotos");
    window.scrollTo({ top: 0 });
  };

  const ler = async () => {
    if (!capa && !contracapa) return;
    setErro(null);
    setEtapa("lendo");
    try {
      const imgs = await Promise.all([capa, contracapa].filter((f): f is Foto => !!f).map((f) => forReading(f.file)));
      const res = await api.extract(imgs);
      setLeitura(res);
      setDraft(draftFrom(res.extraction));
      setEtapa("revisao");
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
      setEtapa("fotos");
    }
  };

  const salvar = async (status: "confirmado" | "pendente") => {
    const input = draftToInput(draft);
    if (!input.title) {
      setErro("Preencha o título.");
      return;
    }
    setSalvando(true);
    setErro(null);
    try {
      const thumb = capa ? await forThumbnail(capa.file) : contracapa ? await forThumbnail(contracapa.file) : null;
      const book = await api.createBook({
        ...input,
        status,
        cover_thumb: thumb,
        added_by: user,
        reviewed_by: status === "confirmado" ? user : null,
      });
      setUltimo({ id: book.id, title: book.title });
      setContador((c) => c + 1);
      recomecar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Shell title="Adicionar livro" action={<NameGate />}>
      {ultimo && etapa === "fotos" && (
        <div className="mb-4 flex items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-900 ring-1 ring-emerald-200">
          <span className="truncate">✓ “{ultimo.title}” salvo{contador > 1 ? ` · ${contador} nesta sessão` : ""}</span>
          <Link href={`/livro/${ultimo.id}`} className="shrink-0 font-semibold underline">ver</Link>
        </div>
      )}

      {erro && <p className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200">{erro}</p>}

      {etapa === "fotos" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <SlotFoto titulo="1. Capa" foto={capa} onPick={(f) => setCapa(foto(f))} onClear={() => setCapa(null)} />
            <SlotFoto titulo="2. Contracapa" foto={contracapa} onPick={(f) => setContracapa(foto(f))} onClear={() => setContracapa(null)} />
          </div>
          <p className="text-center text-xs text-stone-500">
            Dica: na contracapa, enquadre o código de barras — o ISBN ajuda a acertar editora e ano.
          </p>
          <button className="btn-primario w-full" disabled={!capa && !contracapa} onClick={ler}>
            Ler fotos com IA
          </button>
          <button className="w-full text-sm text-stone-500 underline" onClick={() => { setLeitura(null); setEtapa("revisao"); }}>
            Cadastrar sem foto (digitar)
          </button>
        </div>
      )}

      {etapa === "lendo" && (
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-stone-200 border-t-couro" />
          <p className="font-serif text-lg">Lendo a capa…</p>
          <p className="text-sm text-stone-500">Leva uns segundos.</p>
        </div>
      )}

      {etapa === "revisao" && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            {(capa ?? contracapa) && (
              // eslint-disable-next-line @next/next/no-img-element -- prévia local da foto
              <img src={(capa ?? contracapa)!.preview} alt="" className="h-24 w-16 rounded-md object-cover shadow" />
            )}
            <div className="text-sm text-stone-600">
              {leitura ? (
                <>
                  <p className="font-semibold text-tinta">Confira o que a IA leu</p>
                  <p>Campos em amarelo merecem uma olhada.</p>
                </>
              ) : (
                <p className="font-semibold text-tinta">Preencha os dados do livro</p>
              )}
            </div>
          </div>

          {leitura?.duplicates.length ? (
            <div className="rounded-xl bg-orange-50 p-3 text-sm text-orange-900 ring-1 ring-orange-200">
              <p className="font-semibold">Parece que vocês já têm este livro:</p>
              <ul className="mt-1 list-disc pl-5">
                {leitura.duplicates.map((d) => (
                  <li key={d.id}>
                    <Link href={`/livro/${d.id}`} className="underline">{d.title}</Link>
                    {d.authors.length ? ` — ${d.authors.join(", ")}` : ""}
                    {d.shelf ? ` (${d.shelf})` : ""}
                  </li>
                ))}
              </ul>
              <p className="mt-1">Se for outro exemplar, pode salvar mesmo assim.</p>
            </div>
          ) : null}

          {leitura?.extraction.observacoes && (
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
              <span className="font-semibold">Observação da IA:</span> {leitura.extraction.observacoes}
            </p>
          )}

          <BookForm value={draft} onChange={setDraft} confidence={leitura?.extraction.confidence} />

          <div className="sticky bottom-20 z-10 -mx-4 space-y-2 border-t border-stone-200 bg-papel/95 px-4 py-3 backdrop-blur">
            <button className="btn-primario w-full" disabled={salvando} onClick={() => salvar("confirmado")}>
              {salvando ? "Salvando…" : "✓ Está certo — salvar e próximo"}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button className="btn-secundario py-2 text-sm" disabled={salvando} onClick={() => salvar("pendente")}>
                Salvar p/ revisar depois
              </button>
              <button className="btn-secundario py-2 text-sm" disabled={salvando} onClick={recomecar}>
                Descartar
              </button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
