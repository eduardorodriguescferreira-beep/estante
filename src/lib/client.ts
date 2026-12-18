"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { Book, BookInput, ExtractResponse } from "./types";

// Funções que as telas usam para falar com o servidor.

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (res.status === 401) {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- recarrega tudo após perder o login
    window.location.href = "/login";
    throw new Error("Faça login de novo.");
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((json as { error?: string }).error ?? `Erro ${res.status}`);
  return json as T;
}

export const api = {
  listBooks: () => call<Book[]>("/api/books", { cache: "no-store" }),
  getBook: (id: string) => call<Book>(`/api/books/${id}`, { cache: "no-store" }),
  createBook: (input: BookInput) => call<Book>("/api/books", { method: "POST", body: JSON.stringify(input) }),
  updateBook: (id: string, input: Partial<BookInput>) =>
    call<Book>(`/api/books/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
  deleteBook: (id: string) => call<{ ok: true }>(`/api/books/${id}`, { method: "DELETE" }),
  extract: (images: string[]) =>
    call<ExtractResponse>("/api/extract", { method: "POST", body: JSON.stringify({ images }) }),
  setLocations: (items: { id: string; shelf: string | null; position: number | null }[]) =>
    call<{ ok: true }>("/api/books/locations", { method: "POST", body: JSON.stringify(items) }),
};

export const coverUrl = (b: Pick<Book, "id" | "updated_at">) =>
  `/api/books/${b.id}/cover?v=${encodeURIComponent(b.updated_at)}`;

/** Carrega todos os livros (o catálogo inteiro cabe tranquilo no celular). */
export function useBooks() {
  const [books, setBooks] = useState<Book[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    try {
      setBooks(await api.listBooks());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carregamento inicial dos dados
    void reload();
  }, [reload]);
  return { books, error, reload, setBooks };
}

// ---- Nome de quem está usando (guardado só neste celular) ----

const NAME_KEY = "estante_nome";
const listeners = new Set<() => void>();

export function setUserName(name: string) {
  localStorage.setItem(NAME_KEY, name.trim());
  listeners.forEach((l) => l());
}

export function useUserName(): string | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => localStorage.getItem(NAME_KEY),
    () => null,
  );
}

/** Guarda um valor no localStorage (ex.: preferências da tela Organizar). */
export function useLocalState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const raw = localStorage.getItem(key);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lê o valor salvo depois de montar
    if (raw) try { setValue(JSON.parse(raw) as T); } catch {}
    setLoaded(true);
  }, [key]);
  useEffect(() => {
    if (loaded) localStorage.setItem(key, JSON.stringify(value));
  }, [key, value, loaded]);
  return [value, setValue] as const;
}
