"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { obterUsuarioSessao } from "@/lib/session";
import { limparTexto } from "@/lib/sanitize";
import { logErro, MensagensGenericas } from "@/lib/logger";

export type EstadoPeca = { ok?: boolean; erro?: string } | null;

function lerInteiro(valor: FormDataEntryValue | null): number | null {
  if (typeof valor !== "string" || valor.trim() === "") return null;
  const n = Number(valor);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

function lerPreco(valor: FormDataEntryValue | null): number | null {
  if (typeof valor !== "string" || valor.trim() === "") return null;
  const n = Number(valor.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export async function criarPeca(
  _prev: EstadoPeca,
  formData: FormData
): Promise<EstadoPeca> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");

  const nome = limparTexto(formData.get("name"), 120);
  const categoria = limparTexto(formData.get("category"), 60) || null;
  const estoque = lerInteiro(formData.get("stock"));
  const minimo = lerInteiro(formData.get("minStock"));
  const custo = lerPreco(formData.get("costPrice"));
  const venda = lerPreco(formData.get("salePrice"));

  if (!nome || estoque === null || minimo === null || custo === null || venda === null) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }

  try {
    await prisma.part.create({
      data: { name: nome, category: categoria, stock: estoque, minStock: minimo, costPrice: custo, salePrice: venda },
    });
  } catch (erro) {
    logErro("criarPeca", erro, { usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}

export async function ajustarEstoque(
  partId: number,
  delta: number
): Promise<EstadoPeca> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");
  if (!Number.isInteger(partId) || !Number.isInteger(delta) || delta === 0) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }
  try {
    const atual = await prisma.part.findUnique({ where: { id: partId } });
    if (!atual) return { erro: MensagensGenericas.operacaoFalhou };
    const novo = atual.stock + delta;
    if (novo < 0) return { erro: "Estoque não pode ficar negativo." };
    await prisma.part.update({ where: { id: partId }, data: { stock: novo } });
  } catch (erro) {
    logErro("ajustarEstoque", erro, { partId, usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}

export async function excluirPeca(partId: number): Promise<EstadoPeca> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");
  if (!Number.isInteger(partId)) return { erro: MensagensGenericas.dadosInvalidos };
  try {
    const emUso = await prisma.orderPart.count({ where: { partId } });
    if (emUso > 0) return { erro: "Peça já foi usada em ordens e não pode ser excluída." };
    await prisma.part.delete({ where: { id: partId } });
  } catch (erro) {
    logErro("excluirPeca", erro, { partId, usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}
