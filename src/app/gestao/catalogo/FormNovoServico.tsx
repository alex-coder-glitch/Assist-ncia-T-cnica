"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { criarServico, type EstadoServico } from "@/app/gestao/catalogo/actions";
import { useToast } from "@/components/toast";

export default function FormNovoServico() {
  const toast = useToast();
  const router = useRouter();
  const avisado = useRef(false);

  const [estado, action, salvando] = useActionState<EstadoServico, FormData>(
    async (prev: EstadoServico, fd: FormData) => {
      const r = await criarServico(prev, fd);
      if (r?.ok && !avisado.current) {
        avisado.current = true;
        toast("Serviço adicionado ao catálogo.");
        router.refresh();
      } else if (r?.erro) {
        toast(r.erro, "erro");
      }
      return r;
    },
    null
  );

  useEffect(() => {
    if (estado?.ok) avisado.current = false;
  }, [estado]);

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-[2fr_1fr_auto] sm:items-end">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Serviço</span>
        <input name="nome" required maxLength={120} placeholder="Ex.: Troca de tela de iPhone" className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Preço base (R$)</span>
        <input name="preco" required inputMode="decimal" placeholder="350" className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <button
        type="submit"
        disabled={salvando}
        className="w-full rounded-xl bg-primaria px-5 py-2.5 text-sm font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte disabled:opacity-60 sm:w-auto"
      >
        {salvando ? "Salvando…" : "Adicionar"}
      </button>
      <label className="flex flex-col gap-1.5 text-sm sm:col-span-3">
        <span className="text-texto-suave">Descrição curta (opcional)</span>
        <input name="descricao" maxLength={500} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
    </form>
  );
}