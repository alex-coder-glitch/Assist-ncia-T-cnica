import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { prisma } from "@/lib/db";
import { SkeletonLista } from "@/components/skeleton";
import { corStatus, rotuloStatus } from "@/lib/constantes";

export const metadata: Metadata = { title: "Dashboard — Gestão" };

function formatarMoeda(valor: unknown): string {
  if (valor === null || valor === undefined) return "—";
  return Number(valor.toString()).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

async function Painel() {
  await io();
  const [
    total,
    abertas,
    emReparo,
    prontas,
    entregues,
    atrasadas,
    receita,
    recentes,
    financeiro,
  ] = await Promise.all([
    prisma.orderItem.count(),
    prisma.orderItem.count({ where: { status: "ABERTA" } }),
    prisma.orderItem.count({ where: { status: "EM_REPARO" } }),
    prisma.orderItem.count({ where: { status: "PRONTO" } }),
    prisma.orderItem.count({ where: { status: "ENTREGUE" } }),
    prisma.orderItem.count({
      where: {
        expectedDate: { lt: new Date() },
        status: { notIn: ["ENTREGUE", "CANCELADA"] },
      },
    }),
    prisma.orderItem.aggregate({
      _sum: { finalCost: true },
      where: { paymentStatus: "PAGO" },
    }),
    prisma.orderItem.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { client: true },
    }),
    prisma.transaction.aggregate({
      _sum: { amount: true },
      where: { type: "ENTRADA" },
    }),
  ]);

  const kpis = [
    { rotulo: "Ordens no total", valor: total, href: "/gestao/ordens", destaque: false },
    { rotulo: "Abertas", valor: abertas, href: "/gestao/ordens?status=ABERTA", destaque: false },
    { rotulo: "Em reparo", valor: emReparo, href: "/gestao/ordens?status=EM_REPARO", destaque: false },
    { rotulo: "Prontas p/ retirada", valor: prontas, href: "/gestao/ordens?status=PRONTO", destaque: true },
    { rotulo: "Entregues", valor: entregues, href: "/gestao/ordens?status=ENTREGUE", destaque: false },
    { rotulo: "Atrasadas", valor: atrasadas, href: "/gestao/ordens?status=ATRASADAS", destaque: atrasadas > 0 },
  ];

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Painel de gestão</h1>
          <p className="mt-1 text-sm text-texto-suave">
            Acompanhe as ordens, o estoque e o faturamento em um só lugar.
          </p>
        </div>
        <Link
          href="/gestao/ordens/nova"
          prefetch={false}
          className="w-full rounded-xl bg-primaria px-5 py-2.5 text-center font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte sm:w-auto"
        >
          Nova ordem de serviço
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-4 lg:grid-cols-3">
        {kpis.map((k) => (
          <Link
            key={k.rotulo}
            href={k.href}
            prefetch={false}
            className={`rounded-2xl border p-4 transition-transform hover:scale-[1.02] sm:p-5 ${
              k.destaque
                ? "border-primaria/50 bg-primaria/10"
                : "border-borda bg-superficie/50 hover:bg-superficie"
            }`}
          >
            <p className="text-[11px] uppercase tracking-wider text-texto-suave sm:text-xs">
              {k.rotulo}
            </p>
            <p className="mt-2 text-2xl font-bold sm:text-3xl">{k.valor}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_320px]">
        <section className="min-w-0 rounded-2xl border border-borda bg-superficie/50 p-4 sm:p-6">
          <h2 className="font-semibold">Ordens recentes</h2>
          {recentes.length === 0 ? (
            <p className="mt-4 text-sm text-texto-suave">
              Nenhuma ordem ainda. Crie a primeira pela aba Ordens.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-borda">
              {recentes.map((o) => (
                <li key={o.id}>
                  <Link
                    href={`/gestao/ordens/${o.id}`}
                    prefetch={false}
                    className="flex flex-col gap-2 py-3 hover:bg-superficie/60 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">
                        {o.client.name}
                      </span>
                      <span className="block truncate text-xs text-texto-suave">
                        {o.device}
                        {o.brand || o.model
                          ? ` ${[o.brand, o.model].filter(Boolean).join(" ")}`
                          : ""}{" "}
                        — {o.issue.slice(0, 60)}
                      </span>
                    </span>
                    <span
                      className={`w-fit shrink-0 rounded-full border px-2.5 py-1 text-xs ${corStatus(
                        o.status
                      )}`}
                    >
                      {rotuloStatus(o.status)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="min-w-0 rounded-2xl border border-borda bg-superficie/50 p-4 sm:p-6">
          <h2 className="font-semibold">Receita paga</h2>
          <p className="mt-3 text-2xl font-bold text-primaria sm:text-3xl">
            {formatarMoeda(receita._sum.finalCost)}
          </p>
          <p className="mt-1 text-sm text-texto-suave">
            Soma das ordens marcadas como pagas.
          </p>
          <div className="mt-6 space-y-3 text-sm">
            <p className="text-texto-suave">
              Total de entradas registradas:{" "}
              <span className="font-semibold text-texto">
                {formatarMoeda(financeiro._sum.amount)}
              </span>
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              <Link
                href="/gestao/financeiro"
                prefetch={false}
                className="block rounded-lg py-1 text-primaria hover:underline"
              >
                Abrir financeiro →
              </Link>
              <Link
                href="/gestao/ordens"
                prefetch={false}
                className="block rounded-lg py-1 text-primaria hover:underline"
              >
                Ver todas as ordens →
              </Link>
              <Link
                href="/gestao/clientes"
                prefetch={false}
                className="block rounded-lg py-1 text-primaria hover:underline"
              >
                Gerenciar clientes →
              </Link>
              <Link
                href="/gestao/equipamentos"
                prefetch={false}
                className="block rounded-lg py-1 text-primaria hover:underline"
              >
                Ver equipamentos →
              </Link>
              <Link
                href="/gestao/pecas"
                prefetch={false}
                className="block rounded-lg py-1 text-primaria hover:underline"
              >
                Ver peças e estoque →
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function PaginaDashboard() {
  return (
    <Suspense fallback={<SkeletonLista linhas={3} />}>
      <Painel />
    </Suspense>
  );
}
