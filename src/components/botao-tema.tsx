"use client";

import { useSyncExternalStore } from "react";

type Tema = "claro" | "escuro";

const ouvintes = new Set<() => void>();

function inscrever(callback: () => void) {
  ouvintes.add(callback);
  return () => {
    ouvintes.delete(callback);
  };
}

function lerTema(): Tema {
  if (typeof document === "undefined") return "escuro";
  const atual = document.documentElement.dataset.tema;
  if (atual === "claro" || atual === "escuro") return atual;
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "claro" : "escuro";
}

function lerTemaServidor(): Tema {
  return "escuro";
}

export default function BotaoTema() {
  const tema = useSyncExternalStore(inscrever, lerTema, lerTemaServidor);

  function alternar() {
    const novo: Tema = tema === "claro" ? "escuro" : "claro";
    document.documentElement.dataset.tema = novo;
    try {
      localStorage.setItem("techassist-tema", novo);
    } catch {
      // armazenamento indisponível: mantém só na sessão atual
    }
    ouvintes.forEach((fn) => fn());
  }

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={tema === "claro" ? "Mudar para tema escuro" : "Mudar para tema claro"}
      title={tema === "claro" ? "Tema escuro" : "Tema claro"}
      className="rounded-lg border border-borda px-3 py-1.5 text-sm text-texto-suave transition-colors hover:bg-superficie hover:text-texto"
    >
      {tema === "claro" ? "☾ Escuro" : "☀ Claro"}
    </button>
  );
}
