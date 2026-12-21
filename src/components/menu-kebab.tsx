"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export type ItemKebab = {
  rotulo: string;
  aoClicar: () => void;
  perigoso?: boolean;
};

/** Menu Kebab (três pontos) com ações como editar, atualizar e deletar. */
export default function MenuKebab({ itens }: { itens: ItemKebab[] }) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    function fora(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setAberto(false);
      }
    }
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") setAberto(false);
    }
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);

  return (
    <div ref={ref} className="relative inline-block text-left">
      <button
        type="button"
        aria-label="Abrir ações"
        aria-expanded={aberto}
        onClick={() => setAberto((v) => !v)}
        className="rounded-lg p-2 text-texto-suave transition-colors hover:bg-superficie-forte hover:text-texto"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
          <circle cx="8" cy="2.5" r="1.6" />
          <circle cx="8" cy="8" r="1.6" />
          <circle cx="8" cy="13.5" r="1.6" />
        </svg>
      </button>
      {aberto ? (
        <div className="absolute right-0 z-30 mt-1 w-44 overflow-hidden rounded-xl border border-borda bg-superficie shadow-xl">
          {itens.map((item) => (
            <button
              key={item.rotulo}
              type="button"
              onClick={() => {
                setAberto(false);
                item.aoClicar();
              }}
              className={`block w-full px-4 py-2.5 text-left text-sm transition-colors hover:bg-superficie-forte ${
                item.perigoso ? "texto-erro" : "text-texto"
              }`}
            >
              {item.rotulo}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Conteúdo extra que o pai injeta no dropdown (ex.: botão deletar dentro). */
export function KebabConteudo({ children }: { children: ReactNode }) {
  return <>{children}</>;
}