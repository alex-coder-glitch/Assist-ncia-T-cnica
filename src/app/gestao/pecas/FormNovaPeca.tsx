"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { criarPeca, type EstadoPeca } from "./actions";
import { useToast } from "@/components/toast";

export default function FormNovaPeca() {
  const toast = useToast();
  const router = useRouter();
  const [estado, action, salvando] = useActionState<EstadoPeca, FormData>(
    async (prev, fd) => {
      const r = await criarPeca(prev, fd);
      if (r?.ok) {
        toast("Peça cadastrada.");
        router.refresh();
      } else if (r?.erro) {
        toast(r.erro, "erro");
      }
      return r;
    },
    null
  );

  return (
    <form action={action} className="grid gap-4 md:grid-cols-2">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Nome da peça</span>
        <input name="name" required maxLength={120} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Categoria</span>
        <input name="category" maxLength={60} placeholder="Ex.: Tela, Bateria" className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Estoque inicial</span>
        <input name="stock" type="number" min={0} required className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Estoque mínimo</span>
        <input name="minStock" type="number" min={0} required className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Preço de custo (R$)</span>
        <input name="costPrice" inputMode="decimal" required className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Preço de venda (R$)</span>
        <input name="salePrice" inputMode="decimal" required className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      {estado?.erro ? (
        <p className="fundo-erro borda-erro texto-erro rounded-lg border px-3 py-2 text-sm md:col-span-2">{estado.erro}</p>
      ) : null}
      <div className="md:col-span-2">
        <button type="submit" disabled={salvando} className="w-full rounded-xl bg-primaria px-6 py-2.5 font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte disabled:opacity-60 sm:w-auto">
          {salvando ? "Salvando…" : "Cadastrar peça"}
        </button>
      </div>
    </form>
  );
}
