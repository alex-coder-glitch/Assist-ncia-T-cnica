"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { atualizarOrdem, type EstadoEdicao } from "./actions";
import {
  PRIORIDADES,
  STATUS_PAGAMENTO,
  METODOS_PAGAMENTO,
  TIPOS_EQUIPAMENTO,
} from "@/lib/constantes";
import { useToast } from "@/components/toast";

export default function FormularioEdicao({
  orderId,
  device,
  brand,
  model,
  serial,
  issue,
  notes,
  finalCost,
  expectedDate,
  priority,
  diagnosis,
  cause,
  solution,
  warrantyUntil,
  paymentStatus,
  paymentMethod,
}: {
  orderId: number;
  device: string;
  brand: string;
  model: string;
  serial: string;
  issue: string;
  notes: string;
  finalCost: string;
  expectedDate: string;
  priority: string;
  diagnosis: string;
  cause: string;
  solution: string;
  warrantyUntil: string;
  paymentStatus: string;
  paymentMethod: string;
}) {
  const toast = useToast();
  const router = useRouter();
  const jaAvisado = useRef(false);

  const [estado, action, salvando] = useActionState<EstadoEdicao, FormData>(
    async (prev: EstadoEdicao, fd: FormData) => {
      const r = await atualizarOrdem(orderId, prev, fd);
      if (r?.ok && !jaAvisado.current) {
        jaAvisado.current = true;
        toast("Ordem atualizada.");
        router.refresh();
      } else if (r?.erro) {
        toast(r.erro, "erro");
      }
      return r;
    },
    null
  );

  useEffect(() => {
    if (estado?.ok) jaAvisado.current = false;
  }, [estado]);

  return (
    <form action={action} className="grid gap-5 md:grid-cols-2">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">
          Tipo de equipamento <span className="texto-erro">*</span>
        </span>
        <select
          name="device"
          required
          defaultValue={device}
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        >
          <option value="" disabled>Selecione…</option>
          {device &&
          !(TIPOS_EQUIPAMENTO as readonly string[]).includes(device) ? (
            <option value={device}>{device}</option>
          ) : null}
          {TIPOS_EQUIPAMENTO.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Marca</span>
        <input
          name="brand"
          defaultValue={brand}
          maxLength={60}
          placeholder="Ex.: Samsung, Apple, Dell"
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Modelo</span>
        <input
          name="model"
          defaultValue={model}
          maxLength={80}
          placeholder="Ex.: Galaxy A54, Inspiron 15"
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Nº de série</span>
        <input name="serial" defaultValue={serial} maxLength={80} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Prioridade</span>
        <select name="priority" defaultValue={priority} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria">
          {PRIORIDADES.map((p) => (
            <option key={p.valor} value={p.valor}>{p.rotulo}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm md:col-span-2">
        <span className="text-texto-suave">
          Defeito relatado <span className="texto-erro">*</span>
        </span>
        <textarea name="issue" required rows={3} defaultValue={issue} maxLength={1500} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm md:col-span-2">
        <span className="text-texto-suave">Diagnóstico</span>
        <textarea name="diagnosis" rows={2} defaultValue={diagnosis} maxLength={1500} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Causa provável</span>
        <input name="cause" defaultValue={cause} maxLength={200} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Solução aplicada</span>
        <input name="solution" defaultValue={solution} maxLength={200} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Valor final (R$)</span>
        <input name="finalCost" defaultValue={finalCost} inputMode="decimal" className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Previsão de entrega</span>
        <input name="expectedDate" type="date" defaultValue={expectedDate} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Garantia até</span>
        <input name="warrantyUntil" type="date" defaultValue={warrantyUntil} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Status de pagamento</span>
        <select name="paymentStatus" defaultValue={paymentStatus} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria">
          {STATUS_PAGAMENTO.map((s) => (
            <option key={s.valor} value={s.valor}>{s.rotulo}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Método de pagamento</span>
        <select name="paymentMethod" defaultValue={paymentMethod} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria">
          <option value="">Não definido</option>
          {METODOS_PAGAMENTO.map((m) => (
            <option key={m.valor} value={m.valor}>{m.rotulo}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm md:col-span-2">
        <span className="text-texto-suave">Anotações internas</span>
        <textarea name="internalNotes" rows={4} defaultValue={notes} maxLength={4000} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      {estado?.erro ? (
        <p className="fundo-erro borda-erro texto-erro rounded-lg border px-3 py-2 text-sm md:col-span-2">{estado.erro}</p>
      ) : null}
      <div className="md:col-span-2">
        <button
          type="submit"
          disabled={salvando}
          className="w-full rounded-xl bg-primaria px-6 py-2.5 font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte disabled:opacity-60 sm:w-auto"
        >
          {salvando ? "Salvando…" : "Salvar alterações"}
        </button>
      </div>
    </form>
  );
}
