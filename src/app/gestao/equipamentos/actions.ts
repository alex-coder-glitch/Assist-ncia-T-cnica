"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { obterUsuarioSessao } from "@/lib/session";
import { limparTexto } from "@/lib/sanitize";
import { logErro, MensagensGenericas } from "@/lib/logger";

export type EstadoEquipamento = { ok?: boolean; erro?: string } | null;

function lerData(valor: FormDataEntryValue | null): Date | null {
  if (typeof valor !== "string" || valor.trim() === "") return null;
  const d = new Date(`${valor.trim()}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function criarEquipamento(
  _prev: EstadoEquipamento,
  formData: FormData
): Promise<EstadoEquipamento> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");

  const clientId = Number(formData.get("clientId"));
  const tipo = limparTexto(formData.get("type"), 60);
  const marca = limparTexto(formData.get("brand"), 60) || null;
  const modelo = limparTexto(formData.get("model"), 80) || null;
  const serial = limparTexto(formData.get("serial"), 80) || null;
  const garantia = lerData(formData.get("warrantyUntil"));

  if (!Number.isInteger(clientId) || !tipo) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }

  try {
    const cliente = await prisma.client.findUnique({ where: { id: clientId } });
    if (!cliente) return { erro: MensagensGenericas.dadosInvalidos };
    await prisma.equipment.create({
      data: { clientId, type: tipo, brand: marca, model: modelo, serial, warrantyUntil: garantia },
    });
  } catch (erro) {
    logErro("criarEquipamento", erro, { usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}

export async function excluirEquipamento(equipmentId: number): Promise<EstadoEquipamento> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");
  if (!Number.isInteger(equipmentId)) return { erro: MensagensGenericas.dadosInvalidos };
  try {
    const emUso = await prisma.orderItem.count({ where: { equipmentId } });
    if (emUso > 0) return { erro: "Equipamento está ligado a ordens de serviço." };
    await prisma.equipment.delete({ where: { id: equipmentId } });
  } catch (erro) {
    logErro("excluirEquipamento", erro, { equipmentId, usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}
