"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { obterUsuarioSessao } from "@/lib/session";
import { limparTexto } from "@/lib/sanitize";
import { logErro, MensagensGenericas } from "@/lib/logger";

export type EstadoEdicao = { ok?: boolean; erro?: string } | null;

function lerData(valor: FormDataEntryValue | null): Date | null {
  if (typeof valor !== "string" || valor.trim() === "") return null;
  const d = new Date(`${valor.trim()}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function atualizarOrdem(
  orderId: number,
  _prev: EstadoEdicao,
  formData: FormData
): Promise<EstadoEdicao> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");
  if (!Number.isInteger(orderId)) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }

  try {
    const existente = await prisma.orderItem.findUnique({ where: { id: orderId } });
    if (!existente) return { erro: MensagensGenericas.operacaoFalhou };

    const valorBruto = formData.get("finalCost");
    const finalCost =
      typeof valorBruto === "string" && valorBruto.trim() !== ""
        ? Number(valorBruto.replace(",", "."))
        : null;

    const device = limparTexto(formData.get("device"), 60);
    const brand = limparTexto(formData.get("brand"), 60) || null;
    const model = limparTexto(formData.get("model"), 80) || null;
    const issue = limparTexto(formData.get("issue"), 1500);

    if (!device) {
      return { erro: "Informe o tipo de equipamento." };
    }
    if (!issue) {
      return { erro: "Informe o defeito relatado." };
    }

    const prioridade = limparTexto(formData.get("priority"), 10);
    const paymentStatus = limparTexto(formData.get("paymentStatus"), 20);
    const paymentMethod = limparTexto(formData.get("paymentMethod"), 30) || null;

    await prisma.orderItem.update({
      where: { id: orderId },
      data: {
        device,
        brand,
        model,
        serial: limparTexto(formData.get("serial"), 80) || null,
        issue,
        internalNotes: limparTexto(formData.get("internalNotes"), 4000) || null,
        diagnosis: limparTexto(formData.get("diagnosis"), 1500) || null,
        cause: limparTexto(formData.get("cause"), 200) || null,
        solution: limparTexto(formData.get("solution"), 200) || null,
        finalCost:
          finalCost !== null && Number.isFinite(finalCost) && finalCost >= 0
            ? finalCost
            : null,
        expectedDate: lerData(formData.get("expectedDate")),
        warrantyUntil: lerData(formData.get("warrantyUntil")),
        priority: ["NORMAL", "ALTA", "URGENTE"].includes(prioridade)
          ? prioridade
          : "NORMAL",
        paymentStatus: ["PENDENTE", "APROVADO", "RECUSADO", "PAGO", "CANCELADO"].includes(paymentStatus)
          ? paymentStatus
          : "PENDENTE",
        paymentMethod,
        paidAt:
          paymentStatus === "PAGO" && !existente.paidAt
            ? new Date()
            : paymentStatus === "PAGO"
              ? existente.paidAt
              : null,
      },
    });
  } catch (erro) {
    logErro("atualizarOrdem", erro, { orderId, usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}

export type EstadoPecaOS = { ok?: boolean; erro?: string } | null;

export async function adicionarPecaOS(
  orderId: number,
  _prev: EstadoPecaOS,
  formData: FormData
): Promise<EstadoPecaOS> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");
  if (!Number.isInteger(orderId)) return { erro: MensagensGenericas.dadosInvalidos };

  const partId = Number(formData.get("partId"));
  const quantidade = Number(formData.get("quantity"));
  if (!Number.isInteger(partId) || !Number.isInteger(quantidade) || quantidade <= 0) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }

  try {
    const [ordem, peca] = await Promise.all([
      prisma.orderItem.findUnique({ where: { id: orderId } }),
      prisma.part.findUnique({ where: { id: partId } }),
    ]);
    if (!ordem || !peca || !peca.active) return { erro: MensagensGenericas.operacaoFalhou };
    if (peca.stock < quantidade) return { erro: "Estoque insuficiente para esta peça." };

    await prisma.$transaction(async (tx) => {
      const existente = await tx.orderPart.findUnique({
        where: { orderId_partId: { orderId, partId } },
      });
      if (existente) {
        await tx.orderPart.update({
          where: { id: existente.id },
          data: { quantity: existente.quantity + quantidade },
        });
      } else {
        await tx.orderPart.create({
          data: {
            orderId,
            partId,
            quantity: quantidade,
            unitPrice: peca.salePrice,
          },
        });
      }
      await tx.part.update({
        where: { id: partId },
        data: { stock: { decrement: quantidade } },
      });
    });
  } catch (erro) {
    logErro("adicionarPecaOS", erro, { orderId, partId, usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}

export async function removerPecaOS(
  orderId: number,
  orderPartId: number
): Promise<EstadoPecaOS> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");
  if (!Number.isInteger(orderId) || !Number.isInteger(orderPartId)) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }

  try {
    const item = await prisma.orderPart.findUnique({
      where: { id: orderPartId },
      include: { order: true },
    });
    if (!item || item.orderId !== orderId) return { erro: MensagensGenericas.operacaoFalhou };

    await prisma.$transaction(async (tx) => {
      await tx.orderPart.delete({ where: { id: orderPartId } });
      await tx.part.update({
        where: { id: item.partId },
        data: { stock: { increment: item.quantity } },
      });
    });
  } catch (erro) {
    logErro("removerPecaOS", erro, { orderId, orderPartId, usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}
