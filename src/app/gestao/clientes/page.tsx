import { Suspense } from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import Breadcrumb from "@/components/breadcrumb";
import { SkeletonTabela } from "@/components/skeleton";
import FormNovoCliente from "./FormNovoCliente";
import AcoesCliente from "./AcoesCliente";

export const metadata: Metadata = { title: "Clientes — Gestão" };

async function TabelaClientes() {
  const clientes = await prisma.client.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { orders: true } } },
  });

  if (clientes.length === 0) {
    return (
      <p className="rounded-2xl border border-borda bg-superficie/40 p-8 text-center text-sm text-texto-suave">
        Nenhum cliente cadastrado ainda.
      </p>
    );
  }

  return (
    <>
      <div className="space-y-3 md:hidden">
        {clientes.map((c) => (
          <article
            key={c.id}
            className="rounded-2xl border border-borda bg-superficie/40 p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{c.name}</p>
                <p className="mt-1 text-sm text-texto-suave">{c.phone}</p>
                {c.email ? (
                  <p className="truncate text-xs text-texto-suave">{c.email}</p>
                ) : null}
              </div>
              <AcoesCliente clientId={c.id} />
            </div>
            <p className="mt-3 border-t border-borda pt-2.5 text-xs text-texto-suave">
              Ordens vinculadas:{" "}
              <span className="font-semibold text-texto">{c._count.orders}</span>
            </p>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto rounded-2xl border border-borda md:block">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b border-borda bg-superficie/60 text-xs uppercase tracking-wider text-texto-suave">
            <tr>
              <th className="px-4 py-3">Nome</th>
              <th className="px-4 py-3">Telefone</th>
              <th className="px-4 py-3">E-mail</th>
              <th className="px-4 py-3">Ordens</th>
              <th className="px-4 py-3">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borda">
            {clientes.map((c) => (
              <tr key={c.id} className="bg-superficie/30 hover:bg-superficie/60">
                <td className="px-4 py-3 font-medium">{c.name}</td>
                <td className="px-4 py-3">{c.phone}</td>
                <td className="px-4 py-3 text-texto-suave">{c.email ?? "—"}</td>
                <td className="px-4 py-3">{c._count.orders}</td>
                <td className="px-4 py-3 text-right">
                  <AcoesCliente clientId={c.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function PaginaClientes() {
  return (
    <div>
      <Breadcrumb
        itens={[{ rotulo: "Gestão", href: "/gestao" }, { rotulo: "Clientes" }]}
      />
      <h1 className="text-xl font-bold sm:text-2xl">Clientes</h1>
      <p className="mt-1 text-sm text-texto-suave">
        Telefone repetido não cria duplicado — a busca é automática.
      </p>

      <section className="mt-6 rounded-2xl border border-borda bg-superficie/50 p-4 sm:mt-8 sm:p-6">
        <h2 className="mb-5 font-semibold">Novo cliente</h2>
        <FormNovoCliente />
      </section>

      <div className="mt-8 sm:mt-10">
        <Suspense fallback={<SkeletonTabela linhas={5} colunas={5} />}>
          <TabelaClientes />
        </Suspense>
      </div>
    </div>
  );
}