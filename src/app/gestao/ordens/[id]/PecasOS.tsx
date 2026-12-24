"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { adicionarPecaOS, removerPecaOS, type EstadoPecaOS } from "./actions";
import { useToast } from "@/components/toast";

type PecaDisponivel = { id: number; name: string; salePrice: string; stock: number };
type PecaUsada = { id: number; quantity: number; unitPrice: string; part: { name: string } };

export default function PecasOS({
  orderId,
  pecasDisponiveis,
  pecasUsadas,
}: {
  orderId: number;
  pecasDisponiveis: PecaDisponivel[];
  pecasUsadas: PecaUsada[];
}) {
  const toast = useToast();
  const router = useRouter();
  const jaAvisado = useRef(false);

  const [estado, action, salvando] = useActionState<EstadoPecaOS, FormData>(
    async (prev: EstadoPecaOS, fd: FormData) => {
      const r = await adicionarPecaOS(orderId, prev, fd);
      if (r?.ok && !jaAvisado.current) {
        jaAvisado.current = true;
        toast("Peça adicionada à ordem.");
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

  const total = pecasUsadas.reduce(
    (acc, p) => acc + Number(p.unitPrice) * p.quantity,
    0
  );

  return (
    <section className="rounded-2xl border border-borda bg-superficie/50 p-4 sm:p-6">
      <h2 className="font-semibold">Peças utilizadas</h2>
      <p className="mt-1 text-sm text-texto-suave">
        Adicionar uma peça baixa o estoque automaticamente.
      </p>

      {pecasUsadas.length === 0 ? (
        <p className="mt-4 text-sm text-texto-suave">Nenhuma peça vinculada a esta OS.</p>
      ) : (
        <ul className="mt-4 divide-y divide-borda">
          {pecasUsadas.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <span className="min-w-0">
                {p.part.name}
                <span className="text-texto-suave"> × {p.quantity}</span>
              </span>
              <span className="flex items-center gap-3">
                <span>{(Number(p.unitPrice) * p.quantity).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await removerPecaOS(orderId, p.id);
                    if (r?.ok) {
                      toast("Peça removida da ordem.");
                      router.refresh();
                    } else if (r?.erro) {
                      toast(r.erro, "erro");
                    }
                  }}
                  className="rounded-lg border border-borda px-2.5 py-1 text-xs text-texto-suave hover:border-erro hover:text-erro"
                >
                  Remover
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-4 text-sm font-semibold">
        Total de peças:{" "}
        {total.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
      </p>

      <form action={action} className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <select
          name="partId"
          required
          defaultValue=""
          className="w-full min-w-0 rounded-lg border border-borda bg-fundo px-3 py-2.5 text-sm outline-none focus:border-primaria"
        >
          <option value="" disabled>Selecione a peça…</option>
          {pecasDisponiveis.map((p) => (
            <option key={p.id} value={p.id} disabled={p.stock <= 0}>
              {p.name} — {Number(p.salePrice).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} (estoque: {p.stock})
            </option>
          ))}
        </select>
        <input
          name="quantity"
          type="number"
          min={1}
          defaultValue={1}
          className="w-full rounded-lg border border-borda bg-fundo px-3 py-2.5 text-sm outline-none focus:border-primaria sm:w-24"
          aria-label="Quantidade"
        />
        <button
          type="submit"
          disabled={salvando || pecasDisponiveis.length === 0}
          className="w-full rounded-xl bg-primaria px-5 py-2.5 font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte disabled:opacity-60 sm:w-auto"
        >
          {salvando ? "Adicionando…" : "Adicionar peça"}
        </button>
      </form>
      {estado?.erro ? (
        <p className="fundo-erro borda-erro texto-erro mt-3 rounded-lg border px-3 py-2 text-sm">{estado.erro}</p>
      ) : null}
    </section>
  );
}
