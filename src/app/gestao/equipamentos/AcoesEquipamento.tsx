"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { excluirEquipamento, type EstadoEquipamento } from "./actions";
import { useToast } from "@/components/toast";

export default function AcoesEquipamento({ equipmentId }: { equipmentId: number }) {
  const toast = useToast();
  const router = useRouter();
  const [estado, action, salvando] = useActionState<EstadoEquipamento, FormData>(
    async (prev, fd) => {
      const r = await excluirEquipamento(equipmentId);
      if (r?.ok) {
        toast("Equipamento excluído.");
        router.refresh();
      } else if (r?.erro) {
        toast(r.erro, "erro");
      }
      return r;
    },
    null
  );

  return (
    <form action={action}>
      <button
        type="submit"
        disabled={salvando}
        className="rounded-lg border border-borda px-3 py-1.5 text-xs text-texto-suave transition-colors hover:border-erro hover:text-erro disabled:opacity-60"
      >
        {salvando ? "Excluindo…" : "Excluir"}
      </button>
    </form>
  );
}
