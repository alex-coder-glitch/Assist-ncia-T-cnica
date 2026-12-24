"use client";

import { useState } from "react";
import { usePWAInstall } from "@/components/use-pwa-install";

export default function PWAInstallButton({
  className = "",
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [mostrarGuia, setMostrarGuia] = useState(false);

  if (isInstalled) {
    return null;
  }

  async function aoClicar() {
    if (isInstallable) {
      await install();
      return;
    }
    setMostrarGuia(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={aoClicar}
        className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-primaria/40 bg-primaria/10 px-3 py-1.5 text-sm font-medium text-primaria transition-colors hover:bg-primaria/20 ${className}`}
        aria-label="Instalar aplicativo"
      >
        <svg
          className="h-4 w-4 shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V3"
          />
        </svg>
        <span className={compact ? "hidden sm:inline" : ""}>Instalar app</span>
      </button>

      {mostrarGuia ? (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          onClick={() => setMostrarGuia(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-borda bg-superficie p-6 text-left shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="pwa-guide-title" className="text-lg font-semibold text-texto">
              Instalar TechAssist
            </h3>
            {isIOS ? (
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-texto-suave">
                <li>
                  Toque no botão <strong className="text-texto">Compartilhar</strong>{" "}
                  na barra do Safari.
                </li>
                <li>
                  Role a lista e toque em{" "}
                  <strong className="text-texto">Adicionar à Tela de Início</strong>.
                </li>
                <li>
                  Toque em <strong className="text-texto">Adicionar</strong> no canto
                  superior direito.
                </li>
              </ol>
            ) : (
              <div className="mt-3 space-y-3 text-sm text-texto-suave">
                <p>
                  No <strong className="text-texto">celular (Android)</strong>: abra o
                  menu do navegador (⋮) e toque em{" "}
                  <strong className="text-texto">Instalar aplicativo</strong> ou{" "}
                  <strong className="text-texto">Adicionar à tela inicial</strong>.
                </p>
                <p>
                  No <strong className="text-texto">computador (Chrome/Edge)</strong>:
                  clique no ícone de instalação na barra de endereços ou no menu (⋮) →{" "}
                  <strong className="text-texto">Instalar TechAssist</strong>.
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setMostrarGuia(false)}
              className="mt-5 w-full rounded-xl bg-primaria px-4 py-2.5 text-sm font-semibold text-fundo transition-colors hover:bg-primaria-forte"
            >
              Entendi
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
