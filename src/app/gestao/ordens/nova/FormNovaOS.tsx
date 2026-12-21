"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { criarOS, type EstadoOS } from "@/app/gestao/ordens/actions";
import { PRIORIDADES, TIPOS_EQUIPAMENTO } from "@/lib/constantes";

type ServicoCatalogo = { id: number; name: string; basePrice: string };

export default function FormNovaOS({ servicos }: { servicos: ServicoCatalogo[] }) {
  const [equipamento, setEquipamento] = useState("");
  const [servico, setServico] = useState("");
  const [estado, setEstado] = useState<EstadoOS>(null);
  const [orderId, setOrderId] = useState<number | null>(null);
  const [enviando, iniciar] = useTransition();

  if (orderId) {
    return (
      <div className="borda-ok fundo-ok rounded-2xl border p-6 text-center">
        <h2 className="text-lg font-semibold">Ordem de serviço criada!</h2>
        <p className="mt-2 text-sm text-texto-suave">
          A OS foi registrada com sucesso. Você pode visualizar os detalhes agora.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={`/gestao/ordens/${orderId}`}
            className="rounded-xl bg-primaria px-5 py-2.5 font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte"
          >
            Ver ordem de serviço
          </Link>
          <button
            type="button"
            onClick={() => setOrderId(null)}
            className="rounded-xl border border-borda px-5 py-2.5 font-semibold text-texto-suave transition-colors hover:bg-superficie"
          >
            Criar outra OS
          </button>
        </div>
      </div>
    );
  }

  async function aoEnviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    iniciar(async () => {
      const r = await criarOS(null, fd);
      setEstado(r);
      if (r?.ok && r.orderId) setOrderId(r.orderId);
    });
  }

  return (
    <form onSubmit={aoEnviar} className="grid gap-5 md:grid-cols-2">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Nome do cliente</span>
        <input name="nomeCliente" required maxLength={120} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Telefone</span>
        <input name="telefone" required maxLength={40} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm md:col-span-2">
        <span className="text-texto-suave">E-mail (opcional)</span>
        <input name="email" type="email" maxLength={254} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Tipo de equipamento</span>
        <select
          name="equipamento"
          required
          value={equipamento}
          onChange={(e) => setEquipamento(e.target.value)}
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        >
          <option value="" disabled>Selecione…</option>
          {TIPOS_EQUIPAMENTO.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Nº de série (opcional)</span>
        <input name="serial" maxLength={80} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm md:col-span-2">
        <span className="text-texto-suave">Defeito relatado</span>
        <textarea name="relato" required rows={3} maxLength={1500} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Serviço do catálogo (opcional)</span>
        <select
          name="serviceItemId"
          value={servico}
          onChange={(e) => setServico(e.target.value)}
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        >
          <option value="">Sem serviço ligado</option>
          {servicos.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Prioridade</span>
        <select name="prioridade" defaultValue="NORMAL" className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria">
          {PRIORIDADES.map((p) => (
            <option key={p.valor} value={p.valor}>{p.rotulo}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Valor previsto (R$)</span>
        <input name="estimatedCost" inputMode="decimal" className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Previsão de entrega</span>
        <input name="expectedDate" type="date" className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm md:col-span-2">
        <span className="text-texto-suave">Anotações internas (opcional)</span>
        <textarea name="internalNotes" rows={2} maxLength={4000} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      {estado?.erro ? (
        <p className="fundo-erro borda-erro texto-erro rounded-lg border px-3 py-2 text-sm md:col-span-2">
          {estado.erro}
        </p>
      ) : null}
      <div className="md:col-span-2">
        <button
          type="submit"
          disabled={enviando}
          className="rounded-xl bg-primaria px-6 py-2.5 font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte disabled:opacity-60"
        >
          {enviando ? "Criando…" : "Criar ordem de serviço"}
        </button>
      </div>
    </form>
  );
}
