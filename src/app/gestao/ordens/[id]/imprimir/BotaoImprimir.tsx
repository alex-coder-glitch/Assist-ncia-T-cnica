"use client";

export default function BotaoImprimir() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-xl bg-primaria px-5 py-2.5 font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte print:hidden"
    >
      Imprimir / Salvar PDF
    </button>
  );
}
