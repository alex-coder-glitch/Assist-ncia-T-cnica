"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { obterUsuarioSessao } from "@/lib/session";
import { limparTexto } from "@/lib/sanitize";
import { logErro, MensagensGenericas } from "@/lib/logger";

export type EstadoServico = { ok?: boolean; erro?: string } | null;

export async function criarServico(
  _prev: EstadoServico,
  formData: FormData
): Promise<EstadoServico> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");

  const nome = limparTexto(formData.get("nome"), 120);
  const descricao = limparTexto(formData.get("descricao"), 500) || null;
  const precoBruto = limparTexto(formData.get("preco"), 20).replace(",", ".");
  const preco = Number(precoBruto);

  if (!nome || !Number.isFinite(preco) || preco < 0) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }

  try {
    await prisma.serviceItem.create({
      data: { name: nome, description: descricao, basePrice: preco },
    });
  } catch (erro) {
    logErro("criarServico", erro, { usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}

export async function alternarServico(servicoId: number): Promise<EstadoServico> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");
  if (!Number.isInteger(servicoId)) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }
  try {
    const atual = await prisma.serviceItem.findUnique({ where: { id: servicoId } });
    if (!atual) return { erro: MensagensGenericas.operacaoFalhou };
    await prisma.serviceItem.update({
      where: { id: servicoId },
      data: { active: !atual.active },
    });
  } catch (erro) {
    logErro("alternarServico", erro, { servicoId, usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}

export async function excluirServico(servicoId: number): Promise<EstadoServico> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");
  if (!Number.isInteger(servicoId)) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }
  try {
    const emUso = await prisma.orderItem.count({ where: { serviceItemId: servicoId } });
    if (emUso > 0) {
      await prisma.serviceItem.update({
        where: { id: servicoId },
        data: { active: false },
      });
      return { ok: true };
    }
    await prisma.serviceItem.delete({ where: { id: servicoId } });
  } catch (erro) {
    logErro("excluirServico", erro, { servicoId, usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}