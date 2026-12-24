import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import Breadcrumb from "@/components/breadcrumb";
import { SkeletonTabela } from "@/components/skeleton";
import { corStatus, STATUS_ORDEM } from "@/lib/constantes";
import SeletorStatus from "@/components/gestao/seletor-status";
import AcoesOrdem, { LinkNovaOS } from "@/components/gestao/acoes-ordem";

export const metadata: Metadata = { title: "Ordens de serviço — Gestão" };

function formatarData(valor: Date): string {
  return valor.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

function formatarMoeda(valor: unknown): string {
  if (valor === null || valor === undefined) return "—";
  const n = Number(valor.toString());
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

async function TabelaOrdens({ q, status }: { q: string; status: string }) {
  const where: Record<string, unknown> = {};
  if (status && status !== "TODAS") {
    where.status = status;
  }
  if (q) {
    where.OR = [
      { code: { contains: q, mode: "insensitive" } },
      { device: { contains: q, mode: "insensitive" } },
      { brand: { contains: q, mode: "insensitive" } },
      { model: { contains: q, mode: "insensitive" } },
      { issue: { contains: q, mode: "insensitive" } },
      { client: { name: { contains: q, mode: "insensitive" } } },
      { client: { phone: { contains: q } } },
    ];
  }

  const ordens = await prisma.orderItem.findMany({
    where: where as never,
    orderBy: { createdAt: "desc" },
    include: { client: true, serviceItem: true },
  });

  if (ordens.length === 0) {
    return (
      <p className="rounded-2xl border border-borda bg-superficie/40 p-8 text-center text-sm text-texto-suave">
        Nenhuma ordem encontrada. Ajuste a busca ou crie uma nova ordem.
      </p>
    );
  }

  return (
    <>
      <div className="space-y-3 md:hidden">
        {ordens.map((o) => (
          <article
            key={o.id}
            className="rounded-2xl border border-borda bg-superficie/40 p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link
                  href={`/gestao/ordens/${o.id}`}
                  className="font-mono text-xs font-semibold text-primaria hover:underline"
                >
                  {o.code}
                </Link>
                <p className="mt-1 truncate font-medium">{o.client.name}</p>
                <p className="truncate text-sm text-texto-suave">
                  {o.device}
                  {o.brand || o.model
                    ? ` — ${[o.brand, o.model].filter(Boolean).join(" ")}`
                    : ""}
                  {o.serial ? ` (${o.serial})` : ""}
                </p>
              </div>
              <AcoesOrdem orderId={o.id} />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-borda pt-3 text-xs">
              <span className="text-texto-suave">
                Entrada: {formatarData(o.entryDate ?? o.createdAt)}
                {o.exitDate ? ` • Saída: ${formatarData(o.exitDate)}` : ""}
              </span>
              <span className="font-semibold text-texto">
                {formatarMoeda(o.estimatedCost)}
              </span>
            </div>

            <div className="mt-3">
              <span
                className={`inline-block rounded-lg border px-1 ${corStatus(
                  o.status
                )}`}
              >
                <SeletorStatus orderId={o.id} statusAtual={o.status} />
              </span>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto rounded-2xl border border-borda md:block">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-borda bg-superficie/60 text-xs uppercase tracking-wider text-texto-suave">
            <tr>
              <th className="px-4 py-3">Código</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Equipamento</th>
              <th className="px-4 py-3">Entrada</th>
              <th className="px-4 py-3">Saída</th>
              <th className="px-4 py-3">Valor</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borda">
            {ordens.map((o) => (
              <tr key={o.id} className="bg-superficie/30 hover:bg-superficie/60">
                <td className="px-4 py-3">
                  <Link
                    href={`/gestao/ordens/${o.id}`}
                    className="font-mono text-xs text-primaria hover:underline"
                  >
                    {o.code}
                  </Link>
                </td>
                <td className="px-4 py-3">{o.client.name}</td>
                <td className="px-4 py-3">
                  {o.device}
                  {o.brand || o.model ? (
                    <span className="ml-1 text-texto-suave">
                      — {[o.brand, o.model].filter(Boolean).join(" ")}
                    </span>
                  ) : null}
                  {o.serial ? (
                    <span className="ml-1 text-xs text-texto-suave">
                      ({o.serial})
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-xs text-texto-suave">
                  {formatarData(o.entryDate ?? o.createdAt)}
                </td>
                <td className="px-4 py-3 text-xs text-texto-suave">
                  {o.exitDate ? formatarData(o.exitDate) : "—"}
                </td>
                <td className="px-4 py-3">{formatarMoeda(o.estimatedCost)}</td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block rounded-lg border px-1 ${corStatus(
                      o.status
                    )}`}
                  >
                    <SeletorStatus orderId={o.id} statusAtual={o.status} />
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <AcoesOrdem orderId={o.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

async function SecaoOrdens({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q = "", status = "TODAS" } = await searchParams;
  const termo = q.trim().slice(0, 80);

  return (
    <>
      <form
        method="get"
        className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap"
      >
        <input
          name="q"
          defaultValue={termo}
          placeholder="Buscar por código, cliente, marca, modelo…"
          className="w-full rounded-lg border border-borda bg-fundo px-3 py-2.5 text-sm outline-none focus:border-primaria sm:min-w-[220px] sm:flex-1"
        />
        <select
          name="status"
          defaultValue={status}
          className="w-full rounded-lg border border-borda bg-fundo px-3 py-2.5 text-sm outline-none focus:border-primaria sm:w-auto"
        >
          <option value="TODAS">Todos os status</option>
          {STATUS_ORDEM.map((s) => (
            <option key={s.valor} value={s.valor}>
              {s.rotulo}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="w-full rounded-xl bg-primaria px-5 py-2.5 font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte sm:w-auto"
        >
          Buscar
        </button>
        {termo || status !== "TODAS" ? (
          <Link
            href="/gestao/ordens"
            className="w-full self-center rounded-lg border border-borda px-4 py-2.5 text-center text-sm text-texto-suave hover:bg-superficie sm:w-auto"
          >
            Limpar filtros
          </Link>
        ) : null}
      </form>

      <Suspense
        key={`${termo}-${status}`}
        fallback={<SkeletonTabela linhas={6} colunas={7} />}
      >
        <TabelaOrdens q={termo} status={status} />
      </Suspense>
    </>
  );
}

export default function PaginaOrdens({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  return (
    <div>
      <Breadcrumb
        itens={[
          { rotulo: "Gestão", href: "/gestao" },
          { rotulo: "Ordens de serviço" },
        ]}
      />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Ordens de serviço</h1>
          <p className="mt-1 text-sm text-texto-suave">
            Busque por código, cliente ou equipamento e filtre por status.
          </p>
        </div>
        <div className="shrink-0">
          <LinkNovaOS />
        </div>
      </div>

      <Suspense fallback={<SkeletonTabela linhas={6} colunas={7} />}>
        <SecaoOrdens searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
