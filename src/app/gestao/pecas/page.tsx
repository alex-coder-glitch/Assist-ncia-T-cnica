import { Suspense } from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import Breadcrumb from "@/components/breadcrumb";
import { SkeletonTabela } from "@/components/skeleton";
import FormNovaPeca from "./FormNovaPeca";
import AcoesPeca from "./AcoesPeca";

export const metadata: Metadata = { title: "Peças e estoque — Gestão" };

function formatarMoeda(valor: unknown): string {
  const n = Number(valor as string | number);
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

async function Conteudo() {
  const pecas = await prisma.part.findMany({ orderBy: { name: "asc" } });

  return (
    <>
      <section className="rounded-2xl border border-borda bg-superficie/50 p-4 sm:p-6">
        <h2 className="mb-5 font-semibold">Nova peça</h2>
        <FormNovaPeca />
      </section>

      <div className="mt-8 sm:mt-10">
        {pecas.length === 0 ? (
          <p className="rounded-2xl border border-borda bg-superficie/40 p-8 text-center text-sm text-texto-suave">
            Nenhuma peça cadastrada ainda.
          </p>
        ) : (
          <>
            <div className="space-y-3 md:hidden">
              {pecas.map((p) => (
                <article
                  key={p.id}
                  className="rounded-2xl border border-borda bg-superficie/40 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium">{p.name}</p>
                      {p.category ? (
                        <p className="text-xs text-texto-suave">{p.category}</p>
                      ) : null}
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-1 text-xs ${
                        p.stock <= p.minStock
                          ? "borda-erro fundo-erro texto-erro"
                          : "border-borda bg-superficie-forte text-texto-suave"
                      }`}
                    >
                      {p.stock} un.{" "}
                      {p.stock <= p.minStock ? "(baixo)" : ""}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-borda pt-3 text-sm">
                    <div className="flex gap-4 text-xs">
                      <span className="text-texto-suave">
                        Custo:{" "}
                        <strong className="text-texto">
                          {formatarMoeda(p.costPrice)}
                        </strong>
                      </span>
                      <span className="text-texto-suave">
                        Venda:{" "}
                        <strong className="text-primaria">
                          {formatarMoeda(p.salePrice)}
                        </strong>
                      </span>
                    </div>
                    <AcoesPeca partId={p.id} estoque={p.stock} />
                  </div>
                </article>
              ))}
            </div>

            <div className="hidden overflow-x-auto rounded-2xl border border-borda md:block">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-borda bg-superficie/60 text-xs uppercase tracking-wider text-texto-suave">
                  <tr>
                    <th className="px-4 py-3">Peça</th>
                    <th className="px-4 py-3">Categoria</th>
                    <th className="px-4 py-3">Estoque</th>
                    <th className="px-4 py-3">Custo</th>
                    <th className="px-4 py-3">Venda</th>
                    <th className="px-4 py-3">
                      <span className="sr-only">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borda">
                  {pecas.map((p) => (
                    <tr
                      key={p.id}
                      className="bg-superficie/30 hover:bg-superficie/60"
                    >
                      <td className="px-4 py-3 font-medium">{p.name}</td>
                      <td className="px-4 py-3 text-texto-suave">
                        {p.category ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full border px-2.5 py-1 text-xs ${
                            p.stock <= p.minStock
                              ? "borda-erro fundo-erro texto-erro"
                              : "border-borda bg-superficie-forte text-texto-suave"
                          }`}
                        >
                          {p.stock} un.{" "}
                          {p.stock <= p.minStock ? "(abaixo do mínimo)" : ""}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {formatarMoeda(p.costPrice)}
                      </td>
                      <td className="px-4 py-3 text-primaria">
                        {formatarMoeda(p.salePrice)}
                      </td>
                      <td className="px-4 py-3">
                        <AcoesPeca partId={p.id} estoque={p.stock} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </>
  );
}

export default function PaginaPecas() {
  return (
    <div>
      <Breadcrumb
        itens={[
          { rotulo: "Gestão", href: "/gestao" },
          { rotulo: "Peças e estoque" },
        ]}
      />
      <h1 className="text-xl font-bold sm:text-2xl">Peças e estoque</h1>
      <p className="mt-1 text-sm text-texto-suave">
        Controle de entrada e saída de peças usadas nas ordens de serviço.
      </p>
      <div className="mt-6 sm:mt-8">
        <Suspense fallback={<SkeletonTabela linhas={6} colunas={6} />}>
          <Conteudo />
        </Suspense>
      </div>
    </div>
  );
}
