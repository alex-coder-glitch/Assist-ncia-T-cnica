"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { excluirLancamento } from "./actions";
import { useToast } from "@/components/toast";

export default function ExcluirLancamento({ transactionId }: { transactionId: number }) {
  const toast = useToast();
  const router = useRouter();
  const [excluindo, setExcluindo] = useState(false);

  async function excluir() {
    if (!window.confirm("Excluir este lançamento?")) return;
    setExcluindo(true);
    const r = await excluirLancamento(transactionId);
    setExcluindo(false);
    if (r?.ok) {
      toast("Lançamento excluído.");
      router.refresh();
    } else if (r?.erro) {
      toast(r.erro, "erro");
    }
  }

  return (
    <button
      type="button"
      onClick={excluir}
      disabled={excluindo}
      className="rounded-lg border border-borda px-2.5 py-1 text-xs text-texto-suave transition-colors hover:border-erro hover:texto-erro disabled:opacity-60"
    >
      {excluindo ? "Excluindo…" : "Excluir"}
    </button>
  );
}
