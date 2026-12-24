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
  return Number(valor.toString()).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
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
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-borda bg-superficie/50 p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-wider text-texto-suave sm:text-xs">
            Entradas
          </p>
          <p className="mt-2 break-words text-lg font-bold texto-ok sm:text-2xl">
            {formatarMoeda(entradas)}
          </p>
        </div>
        <div className="rounded-2xl border border-borda bg-superficie/50 p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-wider text-texto-suave sm:text-xs">
            Saídas
          </p>
          <p className="mt-2 break-words text-lg font-bold texto-erro sm:text-2xl">
            {formatarMoeda(saidas)}
          </p>
        </div>
        <div className="rounded-2xl border border-primaria/50 bg-primaria/10 p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-wider text-texto-suave sm:text-xs">
            Saldo
          </p>
          <p className="mt-2 break-words text-lg font-bold sm:text-2xl">
            {formatarMoeda(saldo)}
          </p>
        </div>
        <div className="rounded-2xl border border-borda bg-superficie/50 p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-wider text-texto-suave sm:text-xs">
            A receber
          </p>
          <p className="mt-2 break-words text-lg font-bold sm:text-2xl">
            {formatarMoeda(aReceber._sum.finalCost)}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 sm:mt-8 lg:grid-cols-[1fr_1.2fr] lg:gap-8">
        <section className="min-w-0 rounded-2xl border border-borda bg-superficie/50 p-4 sm:p-6">
          <h2 className="mb-5 font-semibold">Novo lançamento</h2>
          <FormularioFinanceiro />
        </section>

        <section className="min-w-0 rounded-2xl border border-borda bg-superficie/50 p-4 sm:p-6">
          <h2 className="font-semibold">Recebimentos de OS</h2>
          <p className="mt-1 text-sm text-texto-suave">
            Registre o recebimento de uma OS pendente para marcar como paga.
          </p>
          <LancamentosOS ordens={ordensPendentes} />
        </section>
      </div>

      <section className="mt-6 rounded-2xl border border-borda bg-superficie/50 p-4 sm:mt-8 sm:p-6">
        <h2 className="font-semibold">Lançamentos</h2>
        {lancamentos.length === 0 ? (
          <p className="mt-4 text-sm text-texto-suave">
            Nenhum lançamento no período selecionado.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-borda">
            {lancamentos.map((l) => (
              <li
                key={l.id}
                className="flex flex-col gap-2 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-3"
              >
                <div className="min-w-0">
                  <p className="font-medium">{l.description}</p>
                  <p className="text-xs text-texto-suave">
                    {l.date.toLocaleDateString("pt-BR")} •{" "}
                    {rotuloCategoria(l.category)}
                    {l.type === "SAIDA" ? " • Saída" : " • Entrada"}
                    {l.order ? ` • OS ${l.order.code}` : ""}
                  </p>
                </div>
                <span className="flex items-center justify-between gap-3 sm:justify-end">
                  <span
                    className={
                      l.type === "ENTRADA"
                        ? "font-semibold texto-ok"
                        : "font-semibold texto-erro"
                    }
                  >
                    {l.type === "ENTRADA" ? "+" : "−"}{" "}
                    {formatarMoeda(l.amount)}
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

async function SecaoFinanceiro({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const { mes = "" } = await searchParams;
  await io();
  const mesAtual = new Date().toISOString().slice(0, 7);
  const mesEfetivo = /^\d{4}-\d{2}$/.test(mes) ? mes : mesAtual;

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Financeiro</h1>
          <p className="mt-1 text-sm text-texto-suave">
            Controle de entradas, saídas e recebimentos de ordens de serviço.
          </p>
        </div>
        <form method="get" className="flex w-full items-center gap-2 sm:w-auto">
          <label htmlFor="mes" className="shrink-0 text-sm text-texto-suave">
            Mês
          </label>
          <input
            id="mes"
            name="mes"
            type="month"
            defaultValue={mesEfetivo}
            className="min-w-0 flex-1 rounded-lg border border-borda bg-fundo px-3 py-2 text-sm outline-none focus:border-primaria sm:flex-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-primaria px-4 py-2 text-sm font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte"
          >
            Filtrar
          </button>
        </form>
      </div>
      <div className="mt-6 sm:mt-8">
        <Suspense fallback={<SkeletonLista linhas={3} />}>
          <ConteudoFinanceiro mes={mesEfetivo} />
        </Suspense>
      </div>
    </>
  );
}

export default function PaginaFinanceiro({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  return (
    <div>
      <Breadcrumb
        itens={[{ rotulo: "Gestão", href: "/gestao" }, { rotulo: "Financeiro" }]}
      />
      <Suspense fallback={<SkeletonLista linhas={3} />}>
        <SecaoFinanceiro searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
