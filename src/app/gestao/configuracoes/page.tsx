import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import Breadcrumb from "@/components/breadcrumb";
import { SkeletonLista } from "@/components/skeleton";
import { obterConfiguracoes } from "@/lib/configuracoes";
import FormularioConfiguracoes from "./FormularioConfiguracoes";

export const metadata: Metadata = { title: "Configurações — Gestão" };

async function ConteudoConfiguracoes() {
  await io();
  const config = await obterConfiguracoes();

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr] lg:gap-8">
      <section className="min-w-0 rounded-2xl border border-borda bg-superficie/50 p-4 sm:p-6">
        <h2 className="mb-5 font-semibold">Dados da assistência</h2>
        <FormularioConfiguracoes
          name={config.name}
          phone={config.phone}
          email={config.email}
          address={config.address}
        />
      </section>

      <section className="min-w-0 rounded-2xl border border-borda bg-superficie/50 p-4 sm:p-6">
        <h2 className="font-semibold">Pré-visualização</h2>
        <p className="mt-1 text-sm text-texto-suave">
          Assim o nome aparece no cabeçalho da gestão e nos relatórios impressos.
        </p>
        <div className="mt-5 rounded-xl border border-borda bg-fundo p-5">
          <p className="text-xl font-bold">{config.name}</p>
          {config.phone ? <p className="mt-1 text-sm text-texto-suave">{config.phone}</p> : null}
          {config.email ? <p className="text-sm text-texto-suave">{config.email}</p> : null}
          {config.address ? <p className="text-sm text-texto-suave">{config.address}</p> : null}
        </div>
      </section>
    </div>
  );
}

export default function PaginaConfiguracoes() {
  return (
    <div>
      <Breadcrumb itens={[{ rotulo: "Gestão", href: "/gestao" }, { rotulo: "Configurações" }]} />
      <h1 className="text-2xl font-bold">Configurações</h1>
      <p className="mt-1 text-sm text-texto-suave">
        Personalize o nome e os contatos da assistência técnica.
      </p>
      <div className="mt-8">
        <Suspense fallback={<SkeletonLista linhas={3} />}>
          <ConteudoConfiguracoes />
        </Suspense>
      </div>
    </div>
  );
}
