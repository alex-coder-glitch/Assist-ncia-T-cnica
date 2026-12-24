"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { obterUsuarioSessao, destruirSessao } from "@/lib/session";
import { limparTexto, limparTelefone, limparEmail } from "@/lib/sanitize";
import { logErro, MensagensGenericas } from "@/lib/logger";

/** Toda ação revalida a sessão NO SERVIDOR antes de tocar em qualquer dado. */
async function exigirSessao() {
  const usuario = await obterUsuarioSessao();
  if (!usuario) redirect("/acesso");
  return usuario;
}

function lerValor(formData: FormData, campo: string, max = 1500): string {
  return limparTexto(formData.get(campo), max);
}

function lerNumero(valor: FormDataEntryValue | null): number | null {
  if (typeof valor !== "string" || valor.trim() === "") return null;
  const n = Number(valor.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function lerData(valor: FormDataEntryValue | null): Date | null {
  if (typeof valor !== "string" || valor.trim() === "") return null;
  const d = new Date(`${valor.trim()}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export type EstadoOS = { ok?: boolean; erro?: string; orderId?: number } | null;

const STATUS_VALIDOS = new Set([
  "ABERTA", "EM_ANALISE", "AGUARDANDO_PECA", "EM_REPARO",
  "PRONTO", "ENTREGUE", "CANCELADA",
]);
const PRIORIDADES_VALIDAS = new Set(["NORMAL", "ALTA", "URGENTE"]);

export async function criarOS(
  _prev: EstadoOS,
  formData: FormData
): Promise<EstadoOS> {
  const usuario = await exigirSessao();
  const nome = lerValor(formData, "nomeCliente", 120);
  const telefone = limparTelefone(formData.get("telefone"));
  const email = limparEmail(formData.get("email"));
  const equipamento = lerValor(formData, "equipamento", 60);
  const brand = lerValor(formData, "brand", 60) || null;
  const model = lerValor(formData, "model", 80) || null;
  const relato = lerValor(formData, "relato");

  if (!equipamento) {
    return { erro: "Informe o tipo de equipamento." };
  }
  if (!relato) {
    return { erro: "Informe o defeito relatado." };
  }
  if (!nome || !telefone) {
    return { erro: MensagensGenericas.dadosInvalidos };
  }

  try {
    const clienteExistente = telefone
      ? await prisma.client.findFirst({ where: { phone: telefone } })
      : null;
    const cliente =
      clienteExistente ??
      (await prisma.client.create({
        data: { name: nome, phone: telefone, email: email || null },
      }));

    // Código sequencial sem ano: OS-0001, OS-0002, ...
    const ultima = await prisma.orderItem.findFirst({
      orderBy: { id: "desc" },
      select: { code: true },
    });
    const numero = Math.max(1, Number(ultima?.code?.replace(/\D/g, "") ?? 0) + 1);
    const codigo = `OS-${String(numero).padStart(4, "0")}`;

    const ordem = await prisma.orderItem.create({
      data: {
        code: codigo,
        clientId: cliente.id,
        userId: usuario.id,
        device: equipamento,
        brand,
        model,
        serial: lerValor(formData, "serial", 80) || null,
        issue: relato,
        status: "ABERTA",
        priority: PRIORIDADES_VALIDAS.has(lerValor(formData, "prioridade", 10))
          ? lerValor(formData, "prioridade", 10)
          : "NORMAL",
        serviceItemId: lerNumero(formData.get("serviceItemId")),
        estimatedCost: lerNumero(formData.get("estimatedCost")),
        expectedDate: lerData(formData.get("expectedDate")),
        internalNotes: lerValor(formData, "internalNotes") || null,
        entryDate: new Date(),
        exitDate: null,
      },
    });
    return { ok: true, orderId: ordem.id };
  } catch (erro) {
    logErro("criarOS", erro, { usuarioId: usuario.id });
    return { erro: MensagensGenericas.operacaoFalhou };
  }
}