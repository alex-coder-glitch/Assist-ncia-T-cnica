import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { prisma } from "@/lib/db";
import Breadcrumb from "@/components/breadcrumb";
import { SkeletonLista } from "@/components/skeleton";
import FormularioFinanceiro from "./FormularioFinanceiro";
import LancamentosOS from "./LancamentosOS";
import ExcluirLancamento from "./ExcluirLancamento";

export const metadata: Metadata = { title: "Financeiro — Gestão" };

function formatarMoeda(valor: unknown): string {
  if (valor === null || valor === undefined) return "—";
  return Number(valor.toString()).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function rotuloCategoria(categoria: string): string {
  const mapa: Record<string, string> = {
    OS: "OS",
    VENDA_PECA: "Venda de peça",
    PECAS: "Peças / estoque",
    FERRAMENTAS: "Ferramentas",
    ALUGUEL: "Aluguel",
    ENERGIA: "Energia / contas",
    IMPOSTOS: "Impostos",
    OUTROS: "Outros",
  };
  return mapa[categoria] ?? categoria;
}

async function ConteudoFinanceiro({ mes }: { mes: string }) {
  const filtro: Record<string, unknown> = {};
  if (/^\d{4}-\d{2}$/.test(mes)) {
    const [ano, m] = mes.split("-").map(Number);
    const inicio = new Date(ano, m - 1, 1);
    const fim = new Date(ano, m, 1);
    filtro.date = { gte: inicio, lt: fim };
  }

  const [lancamentos, ordensPendentes, aReceber] = await Promise.all([
    prisma.transaction.findMany({
      where: filtro,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 100,
      include: { order: true },
    }),
    prisma.orderItem.findMany({
      where: { paymentStatus: { not: "PAGO" }, finalCost: { not: null } },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { client: true },
    }),
    prisma.orderItem.aggregate({
      _sum: { finalCost: true },
      where: { paymentStatus: { not: "PAGO" }, finalCost: { not: null } },
    }),
  ]);

  const entradas = lancamentos
    .filter((l) => l.type === "ENTRADA")
    .reduce((acc, l) => acc + Number(l.amount), 0);
  const saidas = lancamentos
    .filter((l) => l.type === "SAIDA")
    .reduce((acc, l) => acc + Number(l.amount), 0);
  const saldo = entradas - saidas;

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-borda bg-superficie/50 p-5">
          <p className="text-xs uppercase tracking-wider text-texto-suave">Entradas no período</p>
          <p className="mt-2 text-2xl font-bold texto-ok">{formatarMoeda(entradas)}</p>
        </div>
        <div className="rounded-2xl border border-borda bg-superficie/50 p-5">
          <p className="text-xs uppercase tracking-wider text-texto-suave">Saídas no período</p>
          <p className="mt-2 text-2xl font-bold texto-erro">{formatarMoeda(saidas)}</p>
        </div>
        <div className="rounded-2xl border border-primaria/50 bg-primaria/10 p-5">
          <p className="text-xs uppercase tracking-wider text-texto-suave">Saldo no período</p>
          <p className="mt-2 text-2xl font-bold">{formatarMoeda(saldo)}</p>
        </div>
        <div className="rounded-2xl border border-borda bg-superficie/50 p-5">
          <p className="text-xs uppercase tracking-wider text-texto-suave">A receber (OS abertas)</p>
          <p className="mt-2 text-2xl font-bold">{formatarMoeda(aReceber._sum.finalCost)}</p>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        <section className="rounded-2xl border border-borda bg-superficie/50 p-6">
          <h2 className="mb-5 font-semibold">Novo lançamento</h2>
          <FormularioFinanceiro />
        </section>

        <section className="rounded-2xl border border-borda bg-superficie/50 p-6">
          <h2 className="font-semibold">Recebimentos de OS</h2>
          <p className="mt-1 text-sm text-texto-suave">
            Registre o recebimento de uma OS pendente para marcar como paga.
          </p>
          <LancamentosOS ordens={ordensPendentes} />
        </section>
      </div>

      <section className="mt-8 rounded-2xl border border-borda bg-superficie/50 p-6">
        <h2 className="font-semibold">Lançamentos</h2>
        {lancamentos.length === 0 ? (
          <p className="mt-4 text-sm text-texto-suave">Nenhum lançamento no período selecionado.</p>
        ) : (
          <ul className="mt-4 divide-y divide-borda">
            {lancamentos.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <span>
                  <span className="font-medium">{l.description}</span>
                  <span className="ml-2 text-xs text-texto-suave">
                    {l.date.toLocaleDateString("pt-BR")} • {rotuloCategoria(l.category)}
                    {l.type === "SAIDA" ? " • Saída" : " • Entrada"}
                    {l.order ? ` • OS ${l.order.code}` : ""}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <span className={l.type === "ENTRADA" ? "font-semibold texto-ok" : "font-semibold texto-erro"}>
                    {l.type === "ENTRADA" ? "+" : "−"} {formatarMoeda(l.amount)}
                  </span>
                  {!l.order ? <ExcluirLancamento transactionId={l.id} /> : null}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default async function PaginaFinanceiro({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const { mes = "" } = await searchParams;
  await io();
  const mesAtual = new Date().toISOString().slice(0, 7);
  const mesEfetivo = /^\d{4}-\d{2}$/.test(mes) ? mes : mesAtual;

  return (
    <div>
      <Breadcrumb itens={[{ rotulo: "Gestão", href: "/gestao" }, { rotulo: "Financeiro" }]} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Financeiro</h1>
          <p className="mt-1 text-sm text-texto-suave">
            Controle de entradas, saídas e recebimentos de ordens de serviço.
          </p>
        </div>
        <form method="get" className="flex items-center gap-2">
          <label htmlFor="mes" className="text-sm text-texto-suave">
            Mês
          </label>
          <input
            id="mes"
            name="mes"
            type="month"
            defaultValue={mesEfetivo}
            className="rounded-lg border border-borda bg-fundo px-3 py-2 text-sm outline-none focus:border-primaria"
          />
          <button
            type="submit"
            className="rounded-lg bg-primaria px-4 py-2 text-sm font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte"
          >
            Filtrar
          </button>
        </form>
      </div>
      <div className="mt-8">
        <Suspense fallback={<SkeletonLista linhas={3} />}>
          <ConteudoFinanceiro mes={mesEfetivo} />
        </Suspense>
      </div>
    </div>
  );
}
