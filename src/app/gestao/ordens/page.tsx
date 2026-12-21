import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import Breadcrumb from "@/components/breadcrumb";
import { SkeletonTabela } from "@/components/skeleton";
import { corStatus, rotuloStatus, STATUS_ORDEM } from "@/lib/constantes";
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

async function TabelaOrdens({
  q,
  status,
}: {
  q: string;
  status: string;
}) {
  const where: Record<string, unknown> = {};
  if (status && status !== "TODAS") {
    where.status = status;
  }
  if (q) {
    where.OR = [
      { code: { contains: q, mode: "insensitive" } },
      { device: { contains: q, mode: "insensitive" } },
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
      <p className="rounded-2xl border border-borda bg-superficie/40 p-8 text-center text-texto-suave">
        Nenhuma ordem encontrada. Ajuste a busca ou crie uma nova ordem.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-borda">
      <table className="w-full min-w-[900px] text-left text-sm">
        <thead className="border-b border-borda bg-superficie/60 text-xs uppercase tracking-wider text-texto-suave">
          <tr>
            <th className="px-4 py-3">Código</th>
            <th className="px-4 py-3">Cliente</th>
            <th className="px-4 py-3">Equipamento</th>
            <th className="px-4 py-3">Entrada</th>
            <th className="px-4 py-3">Saída</th>
            <th className="px-4 py-3">Valor</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3"><span className="sr-only">Ações</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-borda">
          {ordens.map((o) => (
            <tr key={o.id} className="bg-superficie/30 hover:bg-superficie/60">
              <td className="px-4 py-3">
                <Link href={`/gestao/ordens/${o.id}`} className="font-mono text-xs text-primaria hover:underline">
                  {o.code}
                </Link>
              </td>
              <td className="px-4 py-3">{o.client.name}</td>
              <td className="px-4 py-3">
                {o.device}
                {o.serial ? (
                  <span className="ml-1 text-xs text-texto-suave">({o.serial})</span>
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
                <span className={`inline-block rounded-lg border px-1 ${corStatus(o.status)}`}>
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
  );
}

export default async function PaginaOrdens({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q = "", status = "TODAS" } = await searchParams;
  const termo = q.trim().slice(0, 80);

  return (
    <div>
      <Breadcrumb itens={[{ rotulo: "Gestão", href: "/gestao" }, { rotulo: "Ordens de serviço" }]} />
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Ordens de serviço</h1>
          <p className="mt-1 text-sm text-texto-suave">
            Busque por código, cliente ou equipamento e filtre por status.
          </p>
        </div>
        <LinkNovaOS />
      </div>

      <form method="get" className="mb-6 flex flex-wrap gap-3">
        <input
          name="q"
          defaultValue={termo}
          placeholder="Buscar por código, cliente, equipamento…"
          className="min-w-[240px] flex-1 rounded-lg border border-borda bg-fundo px-3 py-2.5 text-sm outline-none focus:border-primaria"
        />
        <select
          name="status"
          defaultValue={status}
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 text-sm outline-none focus:border-primaria"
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
          className="rounded-xl bg-primaria px-5 py-2.5 font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte"
        >
          Buscar
        </button>
        {termo || status !== "TODAS" ? (
          <Link
            href="/gestao/ordens"
            className="self-center rounded-lg border border-borda px-4 py-2.5 text-sm text-texto-suave hover:bg-superficie"
          >
            Limpar filtros
          </Link>
        ) : null}
      </form>

      <Suspense key={`${termo}-${status}`} fallback={<SkeletonTabela linhas={6} colunas={7} />}>
        <TabelaOrdens q={termo} status={status} />
      </Suspense>
    </div>
  );
}
