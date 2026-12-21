"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { obterUsuarioSessao } from "@/lib/session";
import { limparTexto, limparEmail, limparTelefone } from "@/lib/sanitize";
import { logErro, MensagensGenericas } from "@/lib/logger";

export type EstadoConfiguracoes = { ok?: boolean; erro?: string } | null;

export async function salvarConfiguracoes(
  _prev: EstadoConfiguracoes,
  formData: FormData
): Promise<EstadoConfiguracoes> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");

  const name = limparTexto(formData.get("name"), 60);
  const phoneRaw = limparTexto(formData.get("phone"), 40);
  const emailRaw = limparTexto(formData.get("email"), 254);
  const address = limparTexto(formData.get("address"), 200) || null;

  if (!name) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }
  const phone = phoneRaw ? limparTelefone(phoneRaw) : null;
  const email = emailRaw ? limparEmail(emailRaw) : null;
  if (phoneRaw && !phone) return { erro: MensagensGenericas.dadosInvalidos };
  if (emailRaw && !email) return { erro: MensagensGenericas.dadosInvalidos };

  try {
    await prisma.settings.upsert({
      where: { id: 1 },
      create: { id: 1, name, phone, email, address },
      update: { name, phone, email, address },
    });
  } catch (erro) {
    logErro("salvarConfiguracoes", erro, { usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}
