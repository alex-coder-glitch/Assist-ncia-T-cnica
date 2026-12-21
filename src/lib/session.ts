import { randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { io } from "next/cache";
import { prisma } from "@/lib/db";

export const COOKIE_SESSAO = "ta_sessao";
const DURACAO_DIAS = 7;

export async function isRequestHttps(req?: Request): Promise<boolean> {
  if (req) {
    const proto = req.headers.get("x-forwarded-proto");
    if (proto) return proto.split(",")[0].trim() === "https";
    return req.url.startsWith("https://");
  }
  const h = await headers();
  const proto = h.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return process.env.NODE_ENV === "production";
}

export async function opcoesCookieSessao(expires: Date, req?: Request) {
  const https = await isRequestHttps(req);
  if (https) {
    return {
      httpOnly: true,
      sameSite: "none" as const,
      secure: true,
      partitioned: true,
      path: "/",
      expires,
    };
  }
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: false,
    path: "/",
    expires,
  };
}

/** Cria a sessão no banco e grava o cookie. Só chamável em Server Action. */
export async function criarSessao(userId: number): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expiraEm = new Date(Date.now() + DURACAO_DIAS * 24 * 60 * 60 * 1000);
  await prisma.session.create({
    data: { id: token, userId, expiresAt: expiraEm },
  });
  const store = await cookies();
  store.set(COOKIE_SESSAO, token, await opcoesCookieSessao(expiraEm));
}

/**
 * Valida no servidor: lê o cookie, confere no banco se a sessão
 * existe e não expirou. Retorna o usuário dono da sessão ou null.
 */
export async function obterUsuarioSessao() {
  const store = await cookies();
  const token = store.get(COOKIE_SESSAO)?.value;
  if (!token) return null;
  try {
    // io(): marca leitura de tempo real (expiresAt) fora do shell estático.
    await io();
    const sessao = await prisma.session.findUnique({
      where: { id: token },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    if (!sessao || sessao.expiresAt < new Date()) return null;
    return sessao.user;
  } catch {
    return null;
  }
}

export async function destruirSessao(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE_SESSAO)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { id: token } }).catch(() => {});
  }
  store.set(COOKIE_SESSAO, "", await opcoesCookieSessao(new Date(0)));
}