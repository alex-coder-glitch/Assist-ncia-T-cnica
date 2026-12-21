import { Suspense } from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import Breadcrumb from "@/components/breadcrumb";
import { SkeletonLinha } from "@/components/skeleton";
import FormNovaOS from "./FormNovaOS";

export const metadata: Metadata = { title: "Nova ordem — Gestão" };

async function FormularioComCatalogo() {
  const servicos = await prisma.serviceItem.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });
  return (
    <FormNovaOS
      servicos={servicos.map((s) => ({
        id: s.id,
        name: s.name,
        basePrice: s.basePrice.toString(),
      }))}
    />
  );
}

export default function PaginaNovaOS() {
  return (
    <div className="max-w-3xl">
      <Breadcrumb
        itens={[
          { rotulo: "Gestão", href: "/gestao" },
          { rotulo: "Ordens", href: "/gestao/ordens" },
          { rotulo: "Nova ordem" },
        ]}
      />
      <h1 className="text-2xl font-bold">Nova ordem de serviço</h1>
      <p className="mt-1 text-sm text-texto-suave">
        Cliente novo ou já cadastrado? Basta informar o telefone — a busca é automática.
      </p>
      <div className="mt-8 rounded-2xl border border-borda bg-superficie/50 p-6">
        <Suspense
          fallback={
            <div className="grid gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonLinha key={i} largura={i % 2 === 0 ? "w-full" : "w-2/3"} altura="h-10" />
              ))}
            </div>
          }
        >
          <FormularioComCatalogo />
        </Suspense>
      </div>
    </div>
  );
}