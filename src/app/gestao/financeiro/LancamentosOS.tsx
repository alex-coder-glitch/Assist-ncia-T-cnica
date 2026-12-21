"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { registrarRecebimentoOS, type EstadoFinanceiro } from "./actions";
import { useToast } from "@/components/toast";

type OrdemPendente = {
  id: number;
  code: string;
  finalCost: { toString(): string } | null;
  estimatedCost: { toString(): string } | null;
  client: { name: string };
};

export default function LancamentosOS({ ordens }: { ordens: OrdemPendente[] }) {
  const toast = useToast();
  const router = useRouter();
  const jaAvisado = useRef(false);

  const [estado, action, salvando] = useActionState<EstadoFinanceiro, FormData>(
    async (prev: EstadoFinanceiro, fd: FormData) => {
      const orderId = Number(fd.get("orderId"));
      const r = await registrarRecebimentoOS(orderId, prev, fd);
      if (r?.ok && !jaAvisado.current) {
        jaAvisado.current = true;
        toast("Recebimento registrado.");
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

  if (ordens.length === 0) {
    return <p className="mt-4 text-sm text-texto-suave">Nenhuma OS pendente de recebimento.</p>;
  }

  return (
    <form action={action} className="mt-4 grid gap-3">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Ordem de serviço</span>
        <select name="orderId" required defaultValue="" className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria">
          <option value="" disabled>Selecione a OS…</option>
          {ordens.map((o) => (
            <option key={o.id} value={o.id}>
              {o.code} — {o.client.name} — {((o.finalCost ?? o.estimatedCost) ?? "0").toString()}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Método de pagamento</span>
        <select name="method" defaultValue="" className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria">
          <option value="">Não definido</option>
          <option value="PIX">PIX</option>
          <option value="DINHEIRO">Dinheiro</option>
          <option value="CARTAO_CREDITO">Cartão de crédito</option>
          <option value="CARTAO_DEBITO">Cartão de débito</option>
          <option value="BOLETO">Boleto</option>
          <option value="TRANSFERENCIA">Transferência</option>
          <option value="OUTRO">Outro</option>
        </select>
      </label>
      {estado?.erro ? (
        <p className="fundo-erro borda-erro texto-erro rounded-lg border px-3 py-2 text-sm">{estado.erro}</p>
      ) : null}
      <button
        type="submit"
        disabled={salvando}
        className="rounded-xl bg-primaria px-6 py-2.5 font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte disabled:opacity-60"
      >
        {salvando ? "Registrando…" : "Registrar recebimento"}
      </button>
    </form>
  );
}
