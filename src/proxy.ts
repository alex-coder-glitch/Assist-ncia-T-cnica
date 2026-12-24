import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Guarda leve e otimista: sem cookie de sessão, já manda para /acesso.
 * A validação definitiva é feita no servidor, em cada página de /gestao
 * (que confere a sessão no banco). Este proxy só evita piscar conteúdo
 * restrito antes do redirect.
 */
export function proxy(request: NextRequest) {
  // Server Actions revalidam a sessão no servidor e retornam redirect Flight válido.
  // Redirecionar um POST com Next-Action via 307 faz o cliente receber resposta inválida.
  if (request.method === "POST" && request.headers.has("next-action")) {
    return NextResponse.next();
  }
  const token = request.cookies.get("ta_sessao")?.value;
  if (!token) {
    return NextResponse.redirect(new URL("/acesso", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: "/gestao/:path*",
};