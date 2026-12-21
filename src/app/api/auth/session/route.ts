import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyBearerRequest } from "@/lib/auth-server.ts";
import { getOrCreateUser } from "@/db/users.ts";
import { db } from "@/db/index.ts";
import { sessions } from "@/db/schema.ts";
import { eq } from "drizzle-orm";
import { COOKIE_SESSAO, opcoesCookieSessao } from "@/lib/session";

const DURACAO_DIAS = 7;

export async function POST(req: Request) {
  const decoded = await verifyBearerRequest(req);
  if (!decoded || !decoded.email) {
    return NextResponse.json(
      { error: "Não autorizado: token inválido." },
      { status: 401 }
    );
  }

  try {
    const user = await getOrCreateUser(
      decoded.uid,
      decoded.email,
      decoded.name ?? null
    );
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(
      Date.now() + DURACAO_DIAS * 24 * 60 * 60 * 1000
    );

    await db.insert(sessions).values({
      id: token,
      userId: user.id,
      expiresAt,
    });

    const res = NextResponse.json({
      ok: true,
      user: { id: user.id, name: user.name, email: user.email },
    });
    res.cookies.set(
      COOKIE_SESSAO,
      token,
      await opcoesCookieSessao(expiresAt, req)
    );
    return res;
  } catch (error) {
    console.error("Failed to create authenticated session:", error);
    return NextResponse.json(
      { error: "Não foi possível iniciar a sessão. Tente novamente." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const store = await cookies();
    const token = store.get(COOKIE_SESSAO)?.value;
    if (token) {
      await db.delete(sessions).where(eq(sessions.id, token));
    }
    const res = NextResponse.json({ ok: true });
    res.cookies.set(
      COOKIE_SESSAO,
      "",
      await opcoesCookieSessao(new Date(0), req)
    );
    return res;
  } catch (error) {
    console.error("Failed to destroy session:", error);
    return NextResponse.json(
      { error: "Não foi possível encerrar a sessão." },
      { status: 500 }
    );
  }
}
