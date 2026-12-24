import { Suspense } from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import Breadcrumb from "@/components/breadcrumb";
import { SkeletonTabela } from "@/components/skeleton";
import FormNovoEquipamento from "./FormNovoEquipamento";
import AcoesEquipamento from "./AcoesEquipamento";

export const metadata: Metadata = { title: "Equipamentos — Gestão" };

async function Conteudo() {
  const [equipamentos, clientes] = await Promise.all([
    prisma.equipment.findMany({
      orderBy: { createdAt: "desc" },
      include: { client: true, _count: { select: { orders: true } } },
    }),
    prisma.client.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <>
      <section className="rounded-2xl border border-borda bg-superficie/50 p-4 sm:p-6">
        <h2 className="mb-5 font-semibold">Novo equipamento</h2>
        <FormNovoEquipamento clientes={clientes} />
      </section>

      <div className="mt-8 sm:mt-10">
        {equipamentos.length === 0 ? (
          <p className="rounded-2xl border border-borda bg-superficie/40 p-8 text-center text-sm text-texto-suave">
            Nenhum equipamento cadastrado ainda.
          </p>
        ) : (
          <>
            <div className="space-y-3 md:hidden">
              {equipamentos.map((e) => (
                <article
                  key={e.id}
                  className="rounded-2xl border border-borda bg-superficie/40 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{e.client.name}</p>
                      <p className="mt-1 text-sm">
                        {e.type}
                        {e.brand || e.model ? (
                          <span className="text-texto-suave">
                            {" "}
                            — {[e.brand, e.model].filter(Boolean).join(" ")}
                          </span>
                        ) : null}
                      </p>
                    </div>
                    <AcoesEquipamento equipmentId={e.id} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-borda pt-2.5 text-xs text-texto-suave">
                    <span>Série: {e.serial ?? "—"}</span>
                    <span>
                      Garantia:{" "}
                      {e.warrantyUntil
                        ? e.warrantyUntil.toLocaleDateString("pt-BR")
                        : "—"}
                    </span>
                    <span>Ordens: {e._count.orders}</span>
                  </div>
                </article>
              ))}
            </div>

            <div className="hidden overflow-x-auto rounded-2xl border border-borda md:block">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-borda bg-superficie/60 text-xs uppercase tracking-wider text-texto-suave">
                  <tr>
                    <th className="px-4 py-3">Cliente</th>
                    <th className="px-4 py-3">Equipamento</th>
                    <th className="px-4 py-3">Série</th>
                    <th className="px-4 py-3">Garantia</th>
                    <th className="px-4 py-3">Ordens</th>
                    <th className="px-4 py-3">
                      <span className="sr-only">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borda">
                  {equipamentos.map((e) => (
                    <tr
                      key={e.id}
                      className="bg-superficie/30 hover:bg-superficie/60"
                    >
                      <td className="px-4 py-3 font-medium">{e.client.name}</td>
                      <td className="px-4 py-3">
                        {e.type}
                        {e.brand || e.model ? (
                          <span className="text-texto-suave">
                            {" "}
                            — {[e.brand, e.model].filter(Boolean).join(" ")}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-xs text-texto-suave">
                        {e.serial ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-texto-suave">
                        {e.warrantyUntil
                          ? e.warrantyUntil.toLocaleDateString("pt-BR")
                          : "—"}
                      </td>
                      <td className="px-4 py-3">{e._count.orders}</td>
                      <td className="px-4 py-3 text-right">
                        <AcoesEquipamento equipmentId={e.id} />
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

export default function PaginaEquipamentos() {
  return (
    <div>
      <Breadcrumb
        itens={[
          { rotulo: "Gestão", href: "/gestao" },
          { rotulo: "Equipamentos" },
        ]}
      />
      <h1 className="text-xl font-bold sm:text-2xl">Equipamentos</h1>
      <p className="mt-1 text-sm text-texto-suave">
        Cadastro de aparelhos por cliente, com marca, modelo e garantia.
      </p>
      <div className="mt-6 sm:mt-8">
        <Suspense fallback={<SkeletonTabela linhas={6} colunas={6} />}>
          <Conteudo />
        </Suspense>
      </div>
    </div>
  );
}
