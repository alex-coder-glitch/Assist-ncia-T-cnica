import { Suspense } from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import Breadcrumb from "@/components/breadcrumb";
import { SkeletonTabela } from "@/components/skeleton";
import FormNovoServico from "./FormNovoServico";
import AcoesServico from "./AcoesServico";

export const metadata: Metadata = { title: "Catálogo — Gestão" };

function formatarMoeda(valor: unknown): string {
  const n = Number(
    typeof valor === "object" && valor !== null ? String(valor) : valor
  );
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

async function TabelaCatalogo() {
  const servicos = await prisma.serviceItem.findMany({
    orderBy: { name: "asc" },
  });

  if (servicos.length === 0) {
    return (
      <p className="rounded-2xl border border-borda bg-superficie/40 p-8 text-center text-sm text-texto-suave">
        Catálogo vazio. Adicione o primeiro serviço acima.
      </p>
    );
  }

  return (
    <>
      <div className="space-y-3 md:hidden">
        {servicos.map((s) => (
          <article
            key={s.id}
            className="rounded-2xl border border-borda bg-superficie/40 p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium">{s.name}</p>
                {s.description ? (
                  <p className="mt-1 text-xs text-texto-suave">
                    {s.description}
                  </p>
                ) : null}
              </div>
              <AcoesServico servicoId={s.id} ativo={s.active} />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-borda pt-2.5 text-sm">
              <span className="font-semibold text-primaria">
                {formatarMoeda(s.basePrice)}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs ${
                  s.active
                    ? "borda-ok fundo-ok texto-ok"
                    : "border-borda bg-superficie-forte text-texto-suave"
                }`}
              >
                {s.active ? "À venda no site" : "Desativado"}
              </span>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto rounded-2xl border border-borda md:block">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b border-borda bg-superficie/60 text-xs uppercase tracking-wider text-texto-suave">
            <tr>
              <th className="px-4 py-3">Serviço</th>
              <th className="px-4 py-3">Preço base</th>
              <th className="px-4 py-3">Situação</th>
              <th className="px-4 py-3">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borda">
            {servicos.map((s) => (
              <tr key={s.id} className="bg-superficie/30 hover:bg-superficie/60">
                <td className="px-4 py-3">
                  <p className="font-medium">{s.name}</p>
                  {s.description ? (
                    <p className="mt-0.5 text-xs text-texto-suave">
                      {s.description}
                    </p>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-primaria">
                  {formatarMoeda(s.basePrice)}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full border px-3 py-1 text-xs ${
                      s.active
                        ? "borda-ok fundo-ok texto-ok"
                        : "border-borda bg-superficie-forte text-texto-suave"
                    }`}
                  >
                    {s.active ? "À venda no site" : "Desativado"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <AcoesServico servicoId={s.id} ativo={s.active} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function PaginaCatalogo() {
  return (
    <div>
      <Breadcrumb
        itens={[{ rotulo: "Gestão", href: "/gestao" }, { rotulo: "Catálogo" }]}
      />
      <h1 className="text-xl font-bold sm:text-2xl">Catálogo de serviços</h1>
      <p className="mt-1 text-sm text-texto-suave">
        O que estiver “À venda no site” aparece publicamente em /servicos.
      </p>

      <section className="mt-6 rounded-2xl border border-borda bg-superficie/50 p-4 sm:mt-8 sm:p-6">
        <h2 className="mb-5 font-semibold">Novo serviço</h2>
        <FormNovoServico />
      </section>

      <div className="mt-8 sm:mt-10">
        <Suspense fallback={<SkeletonTabela linhas={5} colunas={4} />}>
          <TabelaCatalogo />
        </Suspense>
      </div>
    </div>
  );
}