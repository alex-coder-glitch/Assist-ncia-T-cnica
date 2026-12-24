import { redirect } from "next/navigation";
import { ProvedorToast } from "@/components/toast";
import BarraNavegacao from "@/components/gestao/barra-navegacao";
import { obterUsuarioSessao } from "@/lib/session";
import { obterConfiguracoes } from "@/lib/configuracoes";

// Área restrita sempre dinâmica: a sessão é conferida no banco a cada request.
export const instant = false;

export default async function LayoutGestao({
  children,
}: {
  children: React.ReactNode;
}) {
  // Validação REAL no servidor: sem sessão válida no banco, nada renderiza.
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");
  const config = await obterConfiguracoes();

  return (
    <ProvedorToast>
      <div className="min-h-screen bg-fundo">
        <BarraNavegacao nomeApp={config.name} />
        <main className="mx-auto max-w-6xl px-4 pb-24 pt-5 sm:pt-8 md:pb-10">
          {children}
        </main>
      </div>
    </ProvedorToast>
  );
}