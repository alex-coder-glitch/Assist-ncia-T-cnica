"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";

type Toast = { id: number; mensagem: string; tipo: "sucesso" | "erro" };

const ContextoToast = createContext<(mensagem: string, tipo?: Toast["tipo"]) => void>(
  () => {}
);

export function useToast() {
  return useContext(ContextoToast);
}

/** Toasts no canto direito, em cima. */
export function ProvedorToast({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const mostrar = useCallback((mensagem: string, tipo: Toast["tipo"] = "sucesso") => {
    const id = Date.now() + Math.random();
    setToasts((atual) => [...atual, { id, mensagem, tipo }]);
    setTimeout(() => {
      setToasts((atual) => atual.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  return (
    <ContextoToast.Provider value={mostrar}>
      {children}
      <div
        aria-live="polite"
        className="fixed left-4 right-4 top-4 z-[60] flex flex-col gap-2 sm:left-auto sm:w-80"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`rounded-xl border px-4 py-3 text-sm shadow-lg backdrop-blur-xl ${
              t.tipo === "sucesso"
                ? "border-primaria/50 bg-superficie/90 text-texto"
                : "borda-erro fundo-erro texto-erro"
            }`}
          >
            {t.mensagem}
          </div>
        ))}
      </div>
    </ContextoToast.Provider>
  );
}