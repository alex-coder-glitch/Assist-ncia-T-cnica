"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { criarCliente, type EstadoCliente } from "@/app/gestao/clientes/actions";
import { useToast } from "@/components/toast";

export default function FormNovoCliente() {
  const toast = useToast();
  const router = useRouter();
  const avisado = useRef(false);

  const [estado, action, salvando] = useActionState<EstadoCliente, FormData>(
    async (prev: EstadoCliente, fd: FormData) => {
      const r = await criarCliente(prev, fd);
      if (r?.ok && !avisado.current) {
        avisado.current = true;
        toast("Cliente salvo.");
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
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Nome</span>
        <input name="nome" required maxLength={120} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Telefone</span>
        <input name="telefone" required maxLength={40} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">E-mail (opcional)</span>
        <input name="email" type="email" maxLength={254} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Endereço (opcional)</span>
        <input name="endereco" maxLength={200} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={salvando}
          className="w-full rounded-xl bg-primaria px-5 py-2.5 text-sm font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte disabled:opacity-60 sm:w-auto"
        >
          {salvando ? "Salvando…" : "Salvar cliente"}
        </button>
      </div>
    </form>
  );
}