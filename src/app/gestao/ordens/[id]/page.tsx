import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import Breadcrumb from "@/components/breadcrumb";
import { corStatus, rotuloStatus, PRIORIDADES, rotuloPagamento, rotuloMetodoPagamento } from "@/lib/constantes";
import FormularioEdicao from "./FormularioEdicao";
import PecasOS from "./PecasOS";

export const metadata: Metadata = { title: "Ordem de serviço — Gestão" };

function paraDataInput(valor: Date | null): string {
  if (!valor) return "";
  return valor.toISOString().slice(0, 10);
}

export default async function PaginaOrdem({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId)) notFound();

  return (
    <div>
      <Breadcrumb
        itens={[
          { rotulo: "Gestão", href: "/gestao" },
          { rotulo: "Ordens", href: "/gestao/ordens" },
          { rotulo: `OS #${orderId}` },
        ]}
      />
      <Suspense fallback={<div className="skeleton h-96 w-full" />}>
        <DetalheOrdem orderId={orderId} />
      </Suspense>
    </div>
  );
}

async function DetalheOrdem({ orderId }: { orderId: number }) {
  const [ordem, pecasDisponiveis] = await Promise.all([
    prisma.orderItem.findUnique({
      where: { id: orderId },
      include: { client: true, serviceItem: true, orderParts: { include: { part: true } } },
    }),
    prisma.part.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, salePrice: true, stock: true },
    }),
  ]);
  if (!ordem) notFound();

  const prioridade =
    PRIORIDADES.find((p) => p.valor === ordem.priority)?.rotulo ?? ordem.priority;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
      <section className="h-fit rounded-2xl border border-borda bg-superficie/50 p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="font-mono text-sm text-primaria">{ordem.code}</p>
          <span className={`rounded-full border px-3 py-1 text-xs ${corStatus(ordem.status)}`}>
            {rotuloStatus(ordem.status)}
          </span>
        </div>
        <dl className="mt-5 space-y-3 text-sm">
          <div><dt className="text-texto-suave">Cliente</dt><dd>{ordem.client.name}</dd></div>
          <div><dt className="text-texto-suave">Telefone</dt><dd>{ordem.client.phone}</dd></div>
          <div><dt className="text-texto-suave">Equipamento</dt><dd>{ordem.device}</dd></div>
          <div><dt className="text-texto-suave">Serviço de catálogo</dt><dd>{ordem.serviceItem?.name ?? "—"}</dd></div>
          <div><dt className="text-texto-suave">Prioridade</dt><dd>{prioridade}</dd></div>
          <div><dt className="text-texto-suave">Valor previsto</dt><dd>{ordem.estimatedCost === null ? "—" : Number(ordem.estimatedCost.toString()).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</dd></div>
          <div><dt className="text-texto-suave">Valor final</dt><dd>{ordem.finalCost === null ? "—" : Number(ordem.finalCost.toString()).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</dd></div>
          <div><dt className="text-texto-suave">Pagamento</dt><dd>{rotuloPagamento(ordem.paymentStatus)} {ordem.paymentMethod ? `• ${rotuloMetodoPagamento(ordem.paymentMethod)}` : ""}</dd></div>
          <div><dt className="text-texto-suave">Entrada</dt><dd>{(ordem.entryDate ?? ordem.createdAt).toLocaleDateString("pt-BR")}</dd></div>
          <div><dt className="text-texto-suave">Saída</dt><dd>{ordem.exitDate ? ordem.exitDate.toLocaleDateString("pt-BR") : "—"}</dd></div>
          <div><dt className="text-texto-suave">Garantia até</dt><dd>{ordem.warrantyUntil ? ordem.warrantyUntil.toLocaleDateString("pt-BR") : "—"}</dd></div>
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={`/gestao/ordens/${ordem.id}/imprimir`} className="rounded-xl bg-primaria px-4 py-2 text-sm font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte">
            Imprimir / PDF
          </Link>
          <Link href="/gestao/ordens" className="inline-block self-center text-sm text-texto-suave underline underline-offset-4 hover:text-texto">
            Voltar para a lista
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-borda bg-superficie/50 p-6">
        <h2 className="mb-5 font-semibold">Atualizar ordem</h2>
        <FormularioEdicao
          orderId={ordem.id}
          serial={ordem.serial ?? ""}
          issue={ordem.issue}
          notes={ordem.internalNotes ?? ""}
          finalCost={ordem.finalCost?.toString() ?? ""}
          expectedDate={paraDataInput(ordem.expectedDate)}
          priority={ordem.priority}
          diagnosis={ordem.diagnosis ?? ""}
          cause={ordem.cause ?? ""}
          solution={ordem.solution ?? ""}
          warrantyUntil={paraDataInput(ordem.warrantyUntil)}
          paymentStatus={ordem.paymentStatus}
          paymentMethod={ordem.paymentMethod ?? ""}
        />
      </section>

      <div className="lg:col-start-2">
        <PecasOS
          orderId={ordem.id}
          pecasDisponiveis={pecasDisponiveis.map((p) => ({
            id: p.id,
            name: p.name,
            salePrice: p.salePrice.toString(),
            stock: p.stock,
          }))}
          pecasUsadas={ordem.orderParts.map((op) => ({
            id: op.id,
            quantity: op.quantity,
            unitPrice: op.unitPrice.toString(),
            part: { name: op.part.name },
          }))}
        />
      </div>
    </div>
  );
}
