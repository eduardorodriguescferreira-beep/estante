"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: senha }),
    });
    if (res.ok) router.replace("/");
    else {
      setErro("Senha incorreta.");
      setEnviando(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6">
      {/* eslint-disable-next-line @next/next/no-img-element -- ícone estático */}
      <img src="/icon.svg" alt="" className="mb-6 h-16 w-16" />
      <h1 className="font-serif text-3xl font-semibold">Estante</h1>
      <p className="mb-6 text-stone-600">O catálogo da biblioteca de casa.</p>
      <form onSubmit={entrar} className="space-y-3">
        <input className="campo" type="password" autoFocus placeholder="Senha" value={senha} onChange={(e) => setSenha(e.target.value)} />
        {erro && <p className="text-sm text-red-700">{erro}</p>}
        <button className="btn-primario w-full" disabled={enviando || !senha}>Entrar</button>
      </form>
    </main>
  );
}
