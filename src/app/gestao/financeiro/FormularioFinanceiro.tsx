"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { criarLancamento, type EstadoFinanceiro } from "./actions";
import { useToast } from "@/components/toast";

const CATEGORIAS: Record<string, { valor: string; rotulo: string }[]> = {
  ENTRADA: [
    { valor: "OS", rotulo: "OS (ordem de serviço)" },
    { valor: "VENDA_PECA", rotulo: "Venda de peça" },
    { valor: "OUTROS", rotulo: "Outros" },
  ],
  SAIDA: [
    { valor: "PECAS", rotulo: "Peças / estoque" },
    { valor: "FERRAMENTAS", rotulo: "Ferramentas" },
    { valor: "ALUGUEL", rotulo: "Aluguel" },
    { valor: "ENERGIA", rotulo: "Energia / contas" },
    { valor: "IMPOSTOS", rotulo: "Impostos" },
    { valor: "OUTROS", rotulo: "Outros" },
  ],
};

export default function FormularioFinanceiro() {
  const toast = useToast();
  const router = useRouter();
  const jaAvisado = useRef(false);
  const [tipo, setTipo] = useState("ENTRADA");
  const [data, setData] = useState(() => new Date().toISOString().slice(0, 10));

  const [estado, action, salvando] = useActionState<EstadoFinanceiro, FormData>(
    async (prev: EstadoFinanceiro, fd: FormData) => {
      const r = await criarLancamento(prev, fd);
      if (r?.ok && !jaAvisado.current) {
        jaAvisado.current = true;
        toast("Lançamento registrado.");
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

  const categorias = CATEGORIAS[tipo] ?? CATEGORIAS.ENTRADA;

  return (
    <form action={action} className="grid gap-4">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Tipo</span>
        <select
          name="type"
          required
          value={tipo}
          onChange={(e) => setTipo(e.target.value)}
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        >
          <option value="ENTRADA">Entrada</option>
          <option value="SAIDA">Saída</option>
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Categoria</span>
        <select
          name="category"
          required
          key={tipo}
          defaultValue={categorias[0]?.valor}
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        >
          {categorias.map((c) => (
            <option key={c.valor} value={c.valor}>
              {c.rotulo}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Descrição</span>
        <input
          name="description"
          required
          maxLength={200}
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Valor (R$)</span>
        <input
          name="amount"
          type="number"
          min={0.01}
          step="0.01"
          required
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Data</span>
        <input
          name="date"
          type="date"
          required
          value={data}
          onChange={(e) => setData(e.target.value)}
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Método de pagamento</span>
        <select
          name="method"
          defaultValue=""
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        >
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
        <p className="fundo-erro borda-erro texto-erro rounded-lg border px-3 py-2 text-sm">
          {estado.erro}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={salvando}
        className="rounded-xl bg-primaria px-6 py-2.5 font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte disabled:opacity-60"
      >
        {salvando ? "Salvando…" : "Registrar lançamento"}
      </button>
    </form>
  );
}
