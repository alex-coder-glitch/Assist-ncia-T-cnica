"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import BotaoTema from "@/components/botao-tema";
import PWAInstallButton from "@/components/pwa-install-button";
import { sair } from "@/app/gestao/actions";

const LINKS = [
  { href: "/gestao", rotulo: "Painel", curto: "Painel" },
  { href: "/gestao/ordens", rotulo: "Ordens de serviço", curto: "Ordens" },
  { href: "/gestao/clientes", rotulo: "Clientes", curto: "Clientes" },
  { href: "/gestao/equipamentos", rotulo: "Equipamentos", curto: "Aparelhos" },
  { href: "/gestao/pecas", rotulo: "Peças", curto: "Peças" },
  { href: "/gestao/financeiro", rotulo: "Financeiro", curto: "Caixa" },
  { href: "/gestao/catalogo", rotulo: "Catálogo", curto: "Catálogo" },
  { href: "/gestao/configuracoes", rotulo: "Configurações", curto: "Config." },
];

function linkAtivo(pathname: string, href: string): boolean {
  if (href === "/gestao") return pathname === "/gestao";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function IconeNav({ href }: { href: string }) {
  switch (href) {
    case "/gestao":
      return (
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 12l9-9 9 9M5 10v10a1 1 0 001 1h4v-6h4v6h4a1 1 0 001-1V10" />
        </svg>
      );
    case "/gestao/ordens":
      return (
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
      );
    case "/gestao/clientes":
      return (
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m9-4a4 4 0 11-8 0 4 4 0 018 0zm6 0a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    default:
      return (
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      );
  }
}

export default function BarraNavegacao({ nomeApp }: { nomeApp: string }) {
  const pathname = usePathname();
  const [menuAberto, setMenuAberto] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-borda bg-fundo/90 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/gestao"
              prefetch={false}
              onClick={() => setMenuAberto(false)}
              className="truncate font-bold text-texto"
            >
              {nomeApp}
              <span className="ml-2 hidden text-xs font-normal text-texto-suave xl:inline">
                gestão
              </span>
            </Link>
          </div>

          <nav
            aria-label="Menu principal"
            className="hidden items-center gap-1 text-sm lg:flex"
          >
            {LINKS.map((l) => {
              const ativo = linkAtivo(pathname, l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  prefetch={false}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 transition-colors ${
                    ativo
                      ? "bg-primaria/15 font-medium text-primaria"
                      : "text-texto-suave hover:bg-superficie hover:text-texto"
                  }`}
                >
                  {l.rotulo}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>
            <div className="hidden sm:block">
              <BotaoTema />
            </div>
            <form action={sair} className="hidden lg:block">
              <button
                type="submit"
                className="whitespace-nowrap rounded-lg border border-borda px-3 py-1.5 text-sm text-texto-suave transition-colors hover:borda-erro hover:texto-erro"
              >
                Sair
              </button>
            </form>
            <button
              type="button"
              onClick={() => setMenuAberto((v) => !v)}
              aria-expanded={menuAberto}
              aria-controls="menu-movel"
              aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-borda text-texto transition-colors hover:bg-superficie lg:hidden"
            >
              {menuAberto ? (
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {menuAberto ? (
          <div
            id="menu-movel"
            className="border-t border-borda bg-superficie px-4 py-4 shadow-xl lg:hidden"
          >
            <nav
              aria-label="Menu móvel"
              className="grid gap-1 sm:grid-cols-2"
            >
              {LINKS.map((l) => {
                const ativo = linkAtivo(pathname, l.href);
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    prefetch={false}
                    onClick={() => setMenuAberto(false)}
                    className={`flex items-center rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                      ativo
                        ? "bg-primaria/15 text-primaria"
                        : "text-texto hover:bg-superficie-forte"
                    }`}
                  >
                    {l.rotulo}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-borda pt-4">
              <div className="sm:hidden">
                <PWAInstallButton />
              </div>
              <div className="sm:hidden">
                <BotaoTema />
              </div>
              <form action={sair} className="ml-auto">
                <button
                  type="submit"
                  className="rounded-lg border border-borda px-4 py-2 text-sm text-texto-suave transition-colors hover:borda-erro hover:texto-erro"
                >
                  Sair
                </button>
              </form>
            </div>
          </div>
        ) : null}
      </header>

      <nav
        aria-label="Atalhos inferiores"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-borda bg-fundo/95 backdrop-blur-xl md:hidden print:hidden"
      >
        <div className="grid grid-cols-4">
          {LINKS.slice(0, 3).map((l) => {
            const ativo = linkAtivo(pathname, l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                prefetch={false}
                onClick={() => setMenuAberto(false)}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                  ativo ? "text-primaria" : "text-texto-suave hover:text-texto"
                }`}
              >
                <IconeNav href={l.href} />
                <span>{l.curto}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMenuAberto((v) => !v)}
            className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
              menuAberto ? "text-primaria" : "text-texto-suave hover:text-texto"
            }`}
          >
            <IconeNav href="menu" />
            <span>Mais</span>
          </button>
        </div>
      </nav>
    </>
  );
}
