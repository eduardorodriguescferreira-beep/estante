"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// Moldura das telas: cabeçalho + conteúdo + barra de navegação inferior (estilo app).

const ABAS = [
  { href: "/", label: "Biblioteca", icon: "M4 4h4v16H4zM10 4h4v16h-4zM15.5 5.5l3.9-.9 3.1 14.6-3.9.9z" },
  { href: "/adicionar", label: "Adicionar", icon: "M12 5v14M5 12h14", destaque: true },
  { href: "/revisar", label: "Revisar", icon: "M5 13l4 4L19 7" },
  { href: "/organizar", label: "Organizar", icon: "M4 6h16M4 12h10M4 18h6" },
];

export function Shell({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <header className="sticky top-0 z-20 border-b border-stone-200/80 bg-papel/95 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-serif text-2xl font-semibold">{title}</h1>
          {action}
        </div>
      </header>
      <main className="flex-1 px-4 pb-28 pt-4">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <ul className="mx-auto grid max-w-xl grid-cols-4">
          {ABAS.map((aba) => {
            const ativa = aba.href === "/" ? pathname === "/" : pathname.startsWith(aba.href);
            return (
              <li key={aba.href}>
                <Link
                  href={aba.href}
                  className={`flex flex-col items-center gap-1 py-2 text-xs font-medium ${ativa ? "text-couro" : "text-stone-500"}`}
                >
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${aba.destaque ? "bg-couro text-white" : ""}`}
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <path d={aba.icon} />
                    </svg>
                  </span>
                  {aba.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
