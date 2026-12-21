import Link from "next/link";
import { redirect } from "next/navigation";
import { ProvedorToast } from "@/components/toast";
import BotaoTema from "@/components/botao-tema";
import { sair } from "@/app/gestao/actions";
import { obterUsuarioSessao } from "@/lib/session";
import { obterConfiguracoes } from "@/lib/configuracoes";

// Área restrita sempre dinâmica: a sessão é conferida no banco a cada request.
export const instant = false;

const LINKS = [
  { href: "/gestao", rotulo: "Painel" },
  { href: "/gestao/ordens", rotulo: "Ordens de serviço" },
  { href: "/gestao/clientes", rotulo: "Clientes" },
  { href: "/gestao/equipamentos", rotulo: "Equipamentos" },
  { href: "/gestao/pecas", rotulo: "Peças" },
  { href: "/gestao/financeiro", rotulo: "Financeiro" },
  { href: "/gestao/catalogo", rotulo: "Catálogo" },
  { href: "/gestao/configuracoes", rotulo: "Configurações" },
];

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
        <header className="sticky top-0 z-40 border-b border-borda bg-fundo/85 backdrop-blur-xl print:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
            <Link href="/gestao" className="whitespace-nowrap font-bold">
              {config.name}
              <span className="ml-2 hidden text-xs font-normal text-texto-suave sm:inline">
                gestão
              </span>
            </Link>
            <nav className="flex items-center gap-1 overflow-x-auto text-sm">
              {LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="whitespace-nowrap rounded-lg px-3 py-1.5 text-texto-suave transition-colors hover:bg-superficie hover:text-texto"
                >
                  {l.rotulo}
                </Link>
              ))}
            </nav>
            <div className="flex items-center gap-2">
              <BotaoTema />
              <form action={sair}>
                <button
                  type="submit"
                  className="whitespace-nowrap rounded-lg border border-borda px-3 py-1.5 text-sm text-texto-suave transition-colors hover:borda-erro hover:texto-erro"
                >
                  Sair
                </button>
              </form>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      </div>
    </ProvedorToast>
  );
}