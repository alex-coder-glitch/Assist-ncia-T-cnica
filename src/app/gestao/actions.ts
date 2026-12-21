"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { obterUsuarioSessao, destruirSessao } from "@/lib/session";
import { limparTexto } from "@/lib/sanitize";
import { logErro, MensagensGenericas } from "@/lib/logger";

async function exigirSessao() {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");
  return usuario;
}

export type EstadoAcao = { ok?: boolean; erro?: string } | null;

export async function mudarStatusOS(
  orderId: number,
  novoStatus: string
): Promise<EstadoAcao> {
  const usuario = await exigirSessao();
  const validos = new Set([
    "ABERTA", "EM_ANALISE", "AGUARDANDO_PECA", "EM_REPARO",
    "PRONTO", "ENTREGUE", "CANCELADA",
  ]);
  if (!Number.isInteger(orderId) || !validos.has(novoStatus)) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }
  try {
    const agora = new Date();
    await prisma.orderItem.update({
      where: { id: orderId },
      data: {
        status: novoStatus,
        deliveredAt: novoStatus === "ENTREGUE" ? agora : null,
        exitDate: novoStatus === "ENTREGUE" ? agora : null,
      },
    });
  } catch (erro) {
    logErro("mudarStatusOS", erro, { orderId, usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}

export async function atualizarNotasOS(
  orderId: number,
  notas: string
): Promise<EstadoAcao> {
  const usuario = await exigirSessao();
  if (!Number.isInteger(orderId)) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }
  try {
    await prisma.orderItem.update({
      where: { id: orderId },
      // Comentário interno: texto do usuário é sanitizado antes de gravar.
      data: { internalNotes: limparTexto(notas, 4000) || null },
    });
  } catch (erro) {
    logErro("atualizarNotasOS", erro, { orderId, usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}

export async function excluirOS(orderId: number): Promise<EstadoAcao> {
  const usuario = await exigirSessao();
  if (!Number.isInteger(orderId)) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }
  try {
    await prisma.orderItem.delete({ where: { id: orderId } });
  } catch (erro) {
    logErro("excluirOS", erro, { orderId, usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}

export async function sair(): Promise<void> {
  await destruirSessao();
  redirect("/acesso");
}