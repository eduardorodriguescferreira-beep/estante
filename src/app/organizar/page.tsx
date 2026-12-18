"use client";

import { useMemo, useState } from "react";
import { Cover } from "@/components/BookCard";
import { Shell } from "@/components/Shell";
import { api, useBooks, useLocalState } from "@/lib/client";
import { CRITERIOS, planejarEstante, type Criterio } from "@/lib/organize";

// Monta um plano de arrumação: em que prateleira e em que ordem cada livro vai.
// Depois de "Salvar posições", cada livro mostra onde ele mora.

interface Config {
  niveis: Criterio[];
  porPrateleira: number;
  quebrarPorGrupo: boolean;
  prefixo: string;
  idioma: string;
}

const PADRAO: Config = { niveis: ["genre", "author", "title"], porPrateleira: 30, quebrarPorGrupo: true, prefixo: "Prateleira", idioma: "" };

const PRESETS: { nome: string; niveis: Criterio[] }[] = [
  { nome: "Gênero → autor", niveis: ["genre", "author", "title"] },
  { nome: "Autor A–Z", niveis: ["author", "series", "title"] },
  { nome: "Idioma → gênero → autor", niveis: ["language", "genre", "author"] },
  { nome: "Editora / coleção", niveis: ["publisher", "series", "author"] },
];

export default function OrganizarPage() {
  const { books, error, reload } = useBooks();
  const [cfg, setCfg] = useLocalState<Config>("estante_organizar", PADRAO);
  const [colocados, setColocados] = useLocalState<string[]>("estante_colocados", []);
  const [salvando, setSalvando] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const idiomas = useMemo(() => [...new Set((books ?? []).map((b) => b.language).filter(Boolean))] as string[], [books]);

  const plano = useMemo(() => {
    const base = (books ?? []).filter((b) => !cfg.idioma || b.language === cfg.idioma);
    return planejarEstante(base, cfg.niveis, cfg.porPrateleira, cfg.quebrarPorGrupo, cfg.prefixo || "Prateleira");
  }, [books, cfg]);

  const total = plano.reduce((n, p) => n + p.livros.length, 0);
  const feitos = new Set(colocados);

  const setNivel = (i: number, v: Criterio | "") => {
    const niveis = [...cfg.niveis];
    if (v) niveis[i] = v;
    else niveis.splice(i, 1);
    setCfg({ ...cfg, niveis: niveis.filter(Boolean) });
  };

  const salvarPosicoes = async () => {
    if (!confirm(`Gravar a prateleira e a posição de ${total} livros? Isso substitui a localização atual deles.`)) return;
    setSalvando(true);
    try {
      await api.setLocations(
        plano.flatMap((p) => p.livros.map((l, i) => ({ id: l.book.id, shelf: p.nome, position: i + 1 }))),
      );
      setMsg("Posições salvas! Agora cada livro mostra onde ele fica.");
      await reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setSalvando(false);
    }
  };

  const alternar = (id: string) =>
    setColocados(feitos.has(id) ? colocados.filter((x) => x !== id) : [...colocados, id]);

  return (
    <Shell title="Organizar estante">
      <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-4">
        <div>
          <p className="rotulo">Ordem dos livros</p>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {PRESETS.map((p) => {
              const ativo = p.niveis.join() === cfg.niveis.join();
              return (
                <button key={p.nome} className={`chip ${ativo ? "border-couro bg-couro text-white" : "border-stone-300 bg-white"}`} onClick={() => setCfg({ ...cfg, niveis: p.niveis })}>
                  {p.nome}
                </button>
              );
            })}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <select
                key={i}
                className="rounded-lg border border-stone-300 bg-white px-2 py-2 text-sm"
                value={cfg.niveis[i] ?? ""}
                onChange={(e) => setNivel(i, e.target.value as Criterio | "")}
                disabled={i > cfg.niveis.length}
              >
                <option value="">{i === 0 ? "—" : "(nenhum)"}</option>
                {CRITERIOS.filter((c) => c.value !== "shelf" && c.value !== "status").map((c) => (
                  <option key={c.value} value={c.value}>{i + 1}º {c.label.replace(" (sobrenome)", "")}</option>
                ))}
              </select>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="rotulo">Livros por prateleira</span>
            <input className="campo" type="number" min={1} inputMode="numeric" value={cfg.porPrateleira} onChange={(e) => setCfg({ ...cfg, porPrateleira: Math.max(1, Number(e.target.value) || 1) })} />
          </label>
          <label className="block">
            <span className="rotulo">Nome da prateleira</span>
            <input className="campo" value={cfg.prefixo} placeholder="Prateleira" onChange={(e) => setCfg({ ...cfg, prefixo: e.target.value })} />
          </label>
        </div>

        {idiomas.length > 1 && (
          <label className="block">
            <span className="rotulo">Só os livros em</span>
            <select className="campo" value={cfg.idioma} onChange={(e) => setCfg({ ...cfg, idioma: e.target.value })}>
              <option value="">Todos os idiomas</option>
              {idiomas.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
        )}

        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-couro" checked={cfg.quebrarPorGrupo} onChange={(e) => setCfg({ ...cfg, quebrarPorGrupo: e.target.checked })} />
          <span>Começar prateleira nova quando mudar o {CRITERIOS.find((c) => c.value === cfg.niveis[0])?.label.toLowerCase() ?? "grupo"} (se a atual já estiver pela metade)</span>
        </label>
      </div>

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {!books && !error && <p className="py-12 text-center text-stone-500">Carregando…</p>}

      {books && total > 0 && (
        <>
          <div className="mt-4 flex items-center justify-between text-sm text-stone-600">
            <span>{plano.length} {plano.length === 1 ? "prateleira" : "prateleiras"} · {total} livros</span>
            <span>{[...feitos].filter((id) => plano.some((p) => p.livros.some((l) => l.book.id === id))).length} já colocados</span>
          </div>
          <p className="mt-1 text-xs text-stone-500">Dica: marque cada livro conforme for colocando na estante.</p>

          <div className="mt-4 space-y-6">
            {plano.map((p) => (
              <section key={p.nome}>
                <h2 className="mb-2 font-serif text-lg font-semibold">{p.nome} <span className="text-sm font-normal text-stone-500">· {p.livros.length}</span></h2>
                <ol className="space-y-1">
                  {p.livros.map((l, i) => (
                    <li key={l.book.id}>
                      {l.novoGrupo && l.grupo && <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-couro">{l.grupo}</p>}
                      <button onClick={() => alternar(l.book.id)} className={`flex w-full items-center gap-3 rounded-xl p-1.5 text-left ${feitos.has(l.book.id) ? "opacity-40" : ""}`}>
                        <span className="w-6 text-right text-xs tabular-nums text-stone-400">{i + 1}</span>
                        <Cover book={l.book} className="h-12 w-8" />
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate font-medium ${feitos.has(l.book.id) ? "line-through" : ""}`}>{l.book.title}</span>
                          <span className="block truncate text-xs text-stone-500">{l.book.authors.join(", ")}</span>
                        </span>
                        <span className={`flex h-6 w-6 items-center justify-center rounded-full border ${feitos.has(l.book.id) ? "border-emerald-600 bg-emerald-600 text-white" : "border-stone-300"}`}>
                          {feitos.has(l.book.id) ? "✓" : ""}
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>

          {msg && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{msg}</p>}
          <div className="mt-6 space-y-2">
            <button className="btn-primario w-full" disabled={salvando} onClick={salvarPosicoes}>
              {salvando ? "Salvando…" : "Salvar posições nos livros"}
            </button>
            {colocados.length > 0 && (
              <button className="w-full py-2 text-sm text-stone-500" onClick={() => setColocados([])}>Desmarcar todos os “colocados”</button>
            )}
          </div>
        </>
      )}
    </Shell>
  );
}
