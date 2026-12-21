"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { ajustarEstoque, excluirPeca, type EstadoPeca } from "./actions";
import { useToast } from "@/components/toast";

export default function AcoesPeca({ partId, estoque }: { partId: number; estoque: number }) {
  const toast = useToast();
  const router = useRouter();

  const [estadoEntrada, actionEntrada] = useActionState<EstadoPeca, FormData>(
    async () => {
      const r = await ajustarEstoque(partId, 1);
      if (r?.ok) { toast("Entrada registrada."); router.refresh(); }
      else if (r?.erro) toast(r.erro, "erro");
      return r;
    },
    null
  );

  const [estadoSaida, actionSaida] = useActionState<EstadoPeca, FormData>(
    async () => {
      const r = await ajustarEstoque(partId, -1);
      if (r?.ok) { toast("Saída registrada."); router.refresh(); }
      else if (r?.erro) toast(r.erro, "erro");
      return r;
    },
    null
  );

  const [estadoExcluir, actionExcluir] = useActionState<EstadoPeca, FormData>(
    async () => {
      const r = await excluirPeca(partId);
      if (r?.ok) { toast("Peça excluída."); router.refresh(); }
      else if (r?.erro) toast(r.erro, "erro");
      return r;
    },
    null
  );

  return (
    <div className="flex flex-wrap justify-end gap-2">
      <form action={actionEntrada}>
        <button type="submit" disabled={!!estadoEntrada?.erro} className="rounded-lg border border-borda px-3 py-1.5 text-xs hover:bg-superficie-forte">
          +1 entrada
        </button>
      </form>
      <form action={actionSaida}>
        <button type="submit" disabled={estoque <= 0} className="rounded-lg border border-borda px-3 py-1.5 text-xs hover:bg-superficie-forte disabled:opacity-50">
          −1 saída
        </button>
      </form>
      <form action={actionExcluir}>
        <button type="submit" className="rounded-lg border border-borda px-3 py-1.5 text-xs text-texto-suave transition-colors hover:border-erro hover:text-erro">
          Excluir
        </button>
      </form>
    </div>
  );
}
