"use client";

import { useState } from "react";
import { setUserName, useUserName } from "@/lib/client";

/** Pergunta o nome de quem está usando (uma vez por celular), para registrar quem cadastrou/revisou. */
export function NameGate() {
  const name = useUserName();
  const [value, setValue] = useState("");
  const [editing, setEditing] = useState(false);

  if (name && !editing) {
    return (
      <button className="text-xs text-stone-500" onClick={() => { setValue(name); setEditing(true); }}>
        {name} · trocar
      </button>
    );
  }
  if (!name || editing) {
    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
        <form
          className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-5 shadow-xl"
          onSubmit={(e) => {
            e.preventDefault();
            if (value.trim()) {
              setUserName(value);
              setEditing(false);
            }
          }}
        >
          <p className="font-serif text-xl font-semibold">Quem está usando?</p>
          <p className="text-sm text-stone-600">Assim o app registra quem cadastrou e quem revisou cada livro.</p>
          <input className="campo" autoFocus placeholder="Seu nome" value={value} onChange={(e) => setValue(e.target.value)} />
          <button className="btn-primario w-full" type="submit">Continuar</button>
        </form>
      </div>
    );
  }
  return null;
}
