"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { obterUsuarioSessao } from "@/lib/session";
import { limparTexto, limparTelefone, limparEmail } from "@/lib/sanitize";
import { logErro, MensagensGenericas } from "@/lib/logger";

export type EstadoCliente = { ok?: boolean; erro?: string } | null;

export async function criarCliente(
  _prev: EstadoCliente,
  formData: FormData
): Promise<EstadoCliente> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");

  const nome = limparTexto(formData.get("nome"), 120);
  const telefone = limparTelefone(formData.get("telefone"));
  const email = limparEmail(formData.get("email"));
  const endereco = limparTexto(formData.get("endereco"), 200) || null;

  if (!nome || !telefone) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }

  try {
    const existente = await prisma.client.findFirst({ where: { phone: telefone } });
    if (existente) {
      return { erro: "Já existe cliente com este telefone." };
    }
    await prisma.client.create({
      data: { name: nome, phone: telefone, email: email || null, address: endereco },
    });
  } catch (erro) {
    logErro("criarCliente", erro, { usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}

export async function excluirCliente(clientId: number): Promise<EstadoCliente> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");
  if (!Number.isInteger(clientId)) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }
  try {
    const temOrdens = await prisma.orderItem.count({ where: { clientId } });
    if (temOrdens > 0) {
      return { erro: "Cliente tem ordens de serviço e não pode ser excluído." };
    }
    await prisma.client.delete({ where: { id: clientId } });
  } catch (erro) {
    logErro("excluirCliente", erro, { clientId, usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}