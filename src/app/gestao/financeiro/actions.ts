"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { obterUsuarioSessao } from "@/lib/session";
import { limparTexto } from "@/lib/sanitize";
import { logErro, MensagensGenericas } from "@/lib/logger";

export type EstadoFinanceiro = { ok?: boolean; erro?: string } | null;

const TIPOS_VALIDOS = new Set(["ENTRADA", "SAIDA"]);
const CATEGORIAS_ENTRADA = new Set(["OS", "VENDA_PECA", "OUTROS"]);
const CATEGORIAS_SAIDA = new Set(["PECAS", "FERRAMENTAS", "ALUGUEL", "ENERGIA", "IMPOSTOS", "OUTROS"]);
const METODOS = new Set(["PIX", "DINHEIRO", "CARTAO_CREDITO", "CARTAO_DEBITO", "BOLETO", "TRANSFERENCIA", "OUTRO"]);

function lerData(valor: FormDataEntryValue | null): Date | null {
  if (typeof valor !== "string" || valor.trim() === "") return null;
  const d = new Date(`${valor.trim()}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function criarLancamento(
  _prev: EstadoFinanceiro,
  formData: FormData
): Promise<EstadoFinanceiro> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");

  const tipo = limparTexto(formData.get("type"), 10);
  const categoria = limparTexto(formData.get("category"), 40);
  const descricao = limparTexto(formData.get("description"), 200);
  const metodo = limparTexto(formData.get("method"), 30) || null;
  const data = lerData(formData.get("date")) ?? new Date();
  const valorBruto = formData.get("amount");
  const amount =
    typeof valorBruto === "string" && valorBruto.trim() !== ""
      ? Number(valorBruto.replace(",", "."))
      : NaN;

  if (!TIPOS_VALIDOS.has(tipo) || !descricao || !Number.isFinite(amount) || amount <= 0) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }
  const categoriasValidas = tipo === "ENTRADA" ? CATEGORIAS_ENTRADA : CATEGORIAS_SAIDA;
  if (!categoriasValidas.has(categoria)) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }
  if (metodo && !METODOS.has(metodo)) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }

  try {
    await prisma.transaction.create({
      data: {
        type: tipo,
        category: categoria,
        description: descricao,
        amount,
        date: data,
        method: metodo,
        userId: usuario.id,
      },
    });
  } catch (erro) {
    logErro("criarLancamento", erro, { usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}

export async function registrarRecebimentoOS(
  orderId: number,
  _prev: EstadoFinanceiro,
  formData: FormData
): Promise<EstadoFinanceiro> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");
  if (!Number.isInteger(orderId)) return { erro: MensagensGenericas.dadosInvalidos };

  const metodo = limparTexto(formData.get("method"), 30) || null;

  try {
    const ordem = await prisma.orderItem.findUnique({ where: { id: orderId } });
    if (!ordem || ordem.paymentStatus === "PAGO") {
      return { erro: "Esta ordem já foi paga ou não existe." };
    }
    const valor = ordem.finalCost ?? ordem.estimatedCost;
    if (!valor || Number(valor) <= 0) {
      return { erro: "Defina o valor final da OS antes de registrar o recebimento." };
    }

    await prisma.$transaction(async (tx) => {
      await tx.transaction.create({
        data: {
          type: "ENTRADA",
          category: "OS",
          description: `Recebimento OS ${ordem.code}`,
          amount: Number(valor),
          date: new Date(),
          method: metodo,
          orderId: ordem.id,
          userId: usuario.id,
        },
      });
      await tx.orderItem.update({
        where: { id: orderId },
        data: {
          paymentStatus: "PAGO",
          paymentMethod: metodo,
          paidAt: new Date(),
        },
      });
    });
  } catch (erro) {
    logErro("registrarRecebimentoOS", erro, { orderId, usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}

export async function excluirLancamento(
  transactionId: number
): Promise<EstadoFinanceiro> {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");
  if (!Number.isInteger(transactionId)) return { erro: MensagensGenericas.dadosInvalidos };

  try {
    const lancamento = await prisma.transaction.findUnique({ where: { id: transactionId } });
    if (!lancamento) return { erro: MensagensGenericas.operacaoFalhou };
    if (lancamento.orderId) {
      return { erro: "Lançamento vinculado a uma OS não pode ser excluído diretamente." };
    }
    await prisma.transaction.delete({ where: { id: transactionId } });
  } catch (erro) {
    logErro("excluirLancamento", erro, { transactionId, usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
  return { ok: true };
}
