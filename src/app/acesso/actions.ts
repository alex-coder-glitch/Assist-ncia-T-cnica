"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { conferirSenha } from "@/lib/password";
import { criarSessao } from "@/lib/session";
import { limparEmail, limparTexto } from "@/lib/sanitize";
import { logErro, MensagensGenericas } from "@/lib/logger";

export type EstadoLogin = { erro: string } | null;

export async function entrar(
  _prevState: EstadoLogin,
  formData: FormData
): Promise<EstadoLogin> {
  const email = limparEmail(formData.get("email"));
  const senha = limparTexto(formData.get("senha"), 100);

  if (!email || !senha) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }

  try {
    const usuario = await prisma.user.findUnique({ where: { email } });
    if (
      !usuario ||
      !usuario.passwordHash ||
      !(await conferirSenha(senha, usuario.passwordHash))
    ) {
      // Log interno sem expor a senha; mensagem genérica para o usuário.
      logErro("login", new Error("Falha de autenticação"), { email });
      return { erro: MensagensGenericas.credenciaisInvalidas };
    }
    await criarSessao(usuario.id);
  } catch (erro) {
    logErro("login", erro, { email });
    return { erro: MensagensGenericas.operacaoFalhou };
  }

  redirect("/gestao");
}