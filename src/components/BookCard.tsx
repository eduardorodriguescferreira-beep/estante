"use client";

import Link from "next/link";
import { useState } from "react";
import { coverUrl } from "@/lib/client";
import type { Book } from "@/lib/types";

export function Cover({ book, className = "h-20 w-14" }: { book: Book; className?: string }) {
  const [quebrada, setQuebrada] = useState(false);
  if (!book.has_cover || quebrada) {
    return (
      <div className={`${className} flex shrink-0 items-center justify-center rounded-md bg-stone-200 p-1 text-center font-serif text-[10px] leading-tight text-stone-500`}>
        {book.title.slice(0, 40)}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- miniatura servida pela nossa API
    <img src={coverUrl(book)} alt="" loading="lazy" onError={() => setQuebrada(true)} className={`${className} shrink-0 rounded-md bg-stone-200 object-cover shadow-sm`} />
  );
}

export function BookCard({ book }: { book: Book }) {
  return (
    <Link href={`/livro/${book.id}`} className="flex gap-3 rounded-xl p-2 active:bg-stone-100">
      <Cover book={book} />
      <div className="min-w-0 flex-1 py-0.5">
        <p className="line-clamp-2 font-serif text-[17px] font-semibold leading-snug">{book.title}</p>
        <p className="truncate text-sm text-stone-600">{book.authors.join(", ") || "Autor desconhecido"}</p>
        <p className="mt-1 flex flex-wrap gap-x-2 text-xs text-stone-500">
          {book.genre && <span>{book.genre}</span>}
          {book.language && book.language !== "Português" && <span>· {book.language}</span>}
          {book.shelf && <span>· {book.shelf}{book.position ? ` #${book.position}` : ""}</span>}
          {book.status === "pendente" && <span className="font-semibold text-amber-700">· a revisar</span>}
        </p>
      </div>
    </Link>
  );
}
