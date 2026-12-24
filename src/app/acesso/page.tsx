import type { Metadata } from "next";
import LoginForm from "./LoginForm";
import BotaoTema from "@/components/botao-tema";
import PWAInstallButton from "@/components/pwa-install-button";
import { obterConfiguracoes } from "@/lib/configuracoes";

export const metadata: Metadata = { title: "Acesso — TechAssist" };
export const instant = false;

export default async function PaginaAcesso() {
  const config = await obterConfiguracoes();
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center gap-6 bg-fundo px-4 py-16">
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <PWAInstallButton compact />
        <BotaoTema />
      </div>
      <div className="text-center">
        <h1 className="text-2xl font-semibold text-texto sm:text-3xl">
          {config.name}
        </h1>
        <p className="mt-1 text-sm text-texto-suave">
          Área restrita da assistência técnica
        </p>
      </div>
      <LoginForm />
    </main>
  );
}