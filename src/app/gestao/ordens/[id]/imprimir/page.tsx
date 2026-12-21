import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { obterConfiguracoes } from "@/lib/configuracoes";
import { rotuloStatus, rotuloPagamento, rotuloMetodoPagamento } from "@/lib/constantes";
import BotaoImprimir from "./BotaoImprimir";

export const metadata: Metadata = { title: "Imprimir ordem de serviço — Gestão" };

function moeda(valor: unknown): string {
  if (valor === null || valor === undefined) return "—";
  return Number(valor.toString()).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function dataOuTraco(valor: Date | null | undefined): string {
  return valor ? valor.toLocaleDateString("pt-BR") : "—";
}

export default async function PaginaImprimir({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId)) notFound();

  const [ordem, config] = await Promise.all([
    prisma.orderItem.findUnique({
      where: { id: orderId },
      include: {
        client: true,
        serviceItem: true,
        orderParts: { include: { part: true }, orderBy: { createdAt: "asc" } },
      },
    }),
    obterConfiguracoes(),
  ]);
  if (!ordem) notFound();

  const totalPecas = ordem.orderParts.reduce(
    (acc, p) => acc + Number(p.unitPrice) * p.quantity,
    0
  );

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/gestao/ordens/${ordem.id}`} className="text-sm text-texto-suave underline underline-offset-4 hover:text-texto">
          ← Voltar para a ordem
        </Link>
        <BotaoImprimir />
      </div>

      <article className="rounded-2xl border border-borda bg-superficie/50 p-6 print:border-0 print:bg-white print:p-0 print:text-black">
        <header className="border-b border-borda pb-4 print:border-black/20">
          <h1 className="text-2xl font-bold">Ordem de Serviço</h1>
          <p className="mt-1 text-sm text-texto-suave print:text-black/70">
            {config.name} • Gerado em {new Date().toLocaleDateString("pt-BR")} às{" "}
            {new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
          </p>
        </header>

        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-texto-suave print:text-black/60">Código</dt>
            <dd className="font-mono font-semibold">{ordem.code}</dd>
          </div>
          <div>
            <dt className="text-texto-suave print:text-black/60">Status</dt>
            <dd>{rotuloStatus(ordem.status)}</dd>
          </div>
          <div>
            <dt className="text-texto-suave print:text-black/60">Cliente</dt>
            <dd>{ordem.client.name}</dd>
          </div>
          <div>
            <dt className="text-texto-suave print:text-black/60">Telefone</dt>
            <dd>{ordem.client.phone}</dd>
          </div>
          <div>
            <dt className="text-texto-suave print:text-black/60">Equipamento</dt>
            <dd>{ordem.device}</dd>
          </div>
          <div>
            <dt className="text-texto-suave print:text-black/60">Nº de série</dt>
            <dd>{ordem.serial ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-texto-suave print:text-black/60">Serviço</dt>
            <dd>{ordem.serviceItem?.name ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-texto-suave print:text-black/60">Prioridade</dt>
            <dd>{ordem.priority}</dd>
          </div>
          <div>
            <dt className="text-texto-suave print:text-black/60">Entrada</dt>
            <dd>{dataOuTraco(ordem.entryDate ?? ordem.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-texto-suave print:text-black/60">Saída</dt>
            <dd>{dataOuTraco(ordem.exitDate ?? ordem.deliveredAt)}</dd>
          </div>
          <div>
            <dt className="text-texto-suave print:text-black/60">Previsão de entrega</dt>
            <dd>{dataOuTraco(ordem.expectedDate)}</dd>
          </div>
          <div>
            <dt className="text-texto-suave print:text-black/60">Garantia até</dt>
            <dd>{dataOuTraco(ordem.warrantyUntil)}</dd>
          </div>
        </dl>

        <section className="mt-6">
          <h2 className="font-semibold">Defeito relatado</h2>
          <p className="mt-1 whitespace-pre-wrap text-sm">{ordem.issue}</p>
        </section>

        {ordem.diagnosis ? (
          <section className="mt-6">
            <h2 className="font-semibold">Diagnóstico</h2>
            <p className="mt-1 whitespace-pre-wrap text-sm">{ordem.diagnosis}</p>
          </section>
        ) : null}

        {ordem.cause || ordem.solution ? (
          <section className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
            {ordem.cause ? (
              <div>
                <h2 className="font-semibold">Causa provável</h2>
                <p className="mt-1">{ordem.cause}</p>
              </div>
            ) : null}
            {ordem.solution ? (
              <div>
                <h2 className="font-semibold">Solução aplicada</h2>
                <p className="mt-1">{ordem.solution}</p>
              </div>
            ) : null}
          </section>
        ) : null}

        <section className="mt-6">
          <h2 className="font-semibold">Peças utilizadas</h2>
          {ordem.orderParts.length === 0 ? (
            <p className="mt-2 text-sm text-texto-suave print:text-black/70">Nenhuma peça vinculada.</p>
          ) : (
            <table className="mt-2 w-full text-left text-sm">
              <thead>
                <tr className="border-b border-borda text-xs uppercase tracking-wider text-texto-suave print:border-black/20 print:text-black/60">
                  <th className="py-2">Peça</th>
                  <th className="py-2">Qtd.</th>
                  <th className="py-2">Unit.</th>
                  <th className="py-2 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {ordem.orderParts.map((p) => (
                  <tr key={p.id} className="border-b border-borda/50 print:border-black/10">
                    <td className="py-2">{p.part.name}</td>
                    <td className="py-2">{p.quantity}</td>
                    <td className="py-2">{moeda(p.unitPrice)}</td>
                    <td className="py-2 text-right">{moeda(Number(p.unitPrice) * p.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="mt-2 text-sm font-semibold">
            Total de peças: {totalPecas.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
          </p>
        </section>

        <section className="mt-6 border-t border-borda pt-4 print:border-black/20">
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-texto-suave print:text-black/60">Valor previsto</dt>
              <dd>{moeda(ordem.estimatedCost)}</dd>
            </div>
            <div>
              <dt className="text-texto-suave print:text-black/60">Valor final</dt>
              <dd className="font-semibold">{moeda(ordem.finalCost)}</dd>
            </div>
            <div>
              <dt className="text-texto-suave print:text-black/60">Pagamento</dt>
              <dd>
                {rotuloPagamento(ordem.paymentStatus)}
                {ordem.paymentMethod ? ` • ${rotuloMetodoPagamento(ordem.paymentMethod)}` : ""}
                {ordem.paidAt ? ` • pago em ${ordem.paidAt.toLocaleDateString("pt-BR")}` : ""}
              </dd>
            </div>
          </dl>
        </section>
      </article>
    </div>
  );
}
