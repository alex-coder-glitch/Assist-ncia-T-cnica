"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { criarEquipamento, type EstadoEquipamento } from "./actions";
import { TIPOS_EQUIPAMENTO } from "@/lib/constantes";
import { useToast } from "@/components/toast";

export default function FormNovoEquipamento({
  clientes,
}: {
  clientes: { id: number; name: string }[];
}) {
  const toast = useToast();
  const router = useRouter();
  const [estado, action, salvando] = useActionState<EstadoEquipamento, FormData>(
    async (prev, fd) => {
      const r = await criarEquipamento(prev, fd);
      if (r?.ok) {
        toast("Equipamento cadastrado.");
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
        <span className="text-texto-suave">Cliente</span>
        <select name="clientId" required className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria">
          <option value="" disabled>Selecione o cliente…</option>
          {clientes.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Tipo de equipamento</span>
        <select name="type" required className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria">
          <option value="" disabled>Selecione…</option>
          {TIPOS_EQUIPAMENTO.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Marca</span>
        <input name="brand" maxLength={60} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Modelo</span>
        <input name="model" maxLength={80} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Nº de série</span>
        <input name="serial" maxLength={80} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Garantia até</span>
        <input name="warrantyUntil" type="date" className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      {estado?.erro ? (
        <p className="fundo-erro borda-erro texto-erro rounded-lg border px-3 py-2 text-sm md:col-span-2">{estado.erro}</p>
      ) : null}
      <div className="md:col-span-2">
        <button type="submit" disabled={salvando} className="w-full rounded-xl bg-primaria px-6 py-2.5 font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte disabled:opacity-60 sm:w-auto">
          {salvando ? "Salvando…" : "Cadastrar equipamento"}
        </button>
      </div>
    </form>
  );
}
