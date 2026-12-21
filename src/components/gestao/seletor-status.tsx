"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { mudarStatusOS } from "@/app/gestao/actions";
import { STATUS_ORDEM } from "@/lib/constantes";
import { useToast } from "@/components/toast";

/** Dropdown de status da OS (seleção) com toast e recarga dos dados. */
export default function SeletorStatus({
  orderId,
  statusAtual,
}: {
  orderId: number;
  statusAtual: string;
}) {
  const [pendente, iniciar] = useTransition();
  const toast = useToast();
  const router = useRouter();

  function aoMudar(novo: string) {
    iniciar(async () => {
      const r = await mudarStatusOS(orderId, novo);
      if (r?.ok) {
        toast("Status atualizado.");
        router.refresh();
      } else {
        toast(r?.erro ?? "Algo deu errado.", "erro");
      }
    });
  }

  return (
    <select
      value={statusAtual}
      disabled={pendente}
      aria-label="Alterar status da ordem"
      onChange={(e) => aoMudar(e.target.value)}
      className="w-full rounded-lg border border-borda bg-fundo px-2.5 py-1.5 text-xs outline-none focus:border-primaria disabled:opacity-50"
    >
      {STATUS_ORDEM.map((s) => (
        <option key={s.valor} value={s.valor}>
          {s.rotulo}
        </option>
      ))}
    </select>
  );
}