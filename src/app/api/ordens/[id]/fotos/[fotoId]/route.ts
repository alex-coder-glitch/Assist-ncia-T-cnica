import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { orderPhotos } from "@/db/schema";
import { obterUsuarioSessao } from "@/lib/session";
import { logErro } from "@/lib/logger";
import {
  TIPOS_IMAGEM_ACEITOS,
  validarOrigemMesmaAplicacao,
} from "@/lib/fotos";

function extrairIdPositivo(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

const MIME_SEGUROS = new Set<string>(TIPOS_IMAGEM_ACEITOS);

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string; fotoId: string }> }
) {
  const usuario = await obterUsuarioSessao();
  if (!usuario) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }

  const { id, fotoId: fotoIdRaw } = await context.params;
  const orderId = extrairIdPositivo(id);
  const fotoId = extrairIdPositivo(fotoIdRaw);
  if (!orderId || !fotoId) {
    return NextResponse.json({ erro: "Parâmetros inválidos." }, { status: 400 });
  }

  try {
    const [foto] = await db
      .select({
        fileName: orderPhotos.fileName,
        mimeType: orderPhotos.mimeType,
        dataBase64: orderPhotos.dataBase64,
      })
      .from(orderPhotos)
      .where(and(eq(orderPhotos.id, fotoId), eq(orderPhotos.orderId, orderId)))
      .limit(1);

    if (!foto) {
      return NextResponse.json({ erro: "Foto não encontrada." }, { status: 404 });
    }

    const mimeType = MIME_SEGUROS.has(foto.mimeType)
      ? foto.mimeType
      : "application/octet-stream";
    const buffer = Buffer.from(foto.dataBase64, "base64");
    const download = new URL(req.url).searchParams.get("download") === "1";

    const headers = new Headers({
      "Content-Type": mimeType,
      "Content-Length": String(buffer.byteLength),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=3600",
    });

    if (download) {
      const nomeDownload = foto.fileName.replace(/["\\\r\n]/g, "_");
      headers.set(
        "Content-Disposition",
        `attachment; filename="${nomeDownload}"`
      );
    } else {
      headers.set("Content-Disposition", "inline");
    }

    return new NextResponse(new Uint8Array(buffer), { status: 200, headers });
  } catch (erro) {
    logErro("obterFotoOS", erro, { orderId, fotoId, usuarioId: usuario.id });
    return NextResponse.json(
      { erro: "Não foi possível carregar a foto." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string; fotoId: string }> }
) {
  if (!validarOrigemMesmaAplicacao(req)) {
    return NextResponse.json({ erro: "Origem inválida." }, { status: 403 });
  }

  const usuario = await obterUsuarioSessao();
  if (!usuario) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }

  const { id, fotoId: fotoIdRaw } = await context.params;
  const orderId = extrairIdPositivo(id);
  const fotoId = extrairIdPositivo(fotoIdRaw);
  if (!orderId || !fotoId) {
    return NextResponse.json({ erro: "Parâmetros inválidos." }, { status: 400 });
  }

  try {
    const deletadas = await db
      .delete(orderPhotos)
      .where(and(eq(orderPhotos.id, fotoId), eq(orderPhotos.orderId, orderId)))
      .returning({ id: orderPhotos.id });

    if (deletadas.length === 0) {
      return NextResponse.json({ erro: "Foto não encontrada." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (erro) {
    logErro("excluirFotoOS", erro, { orderId, fotoId, usuarioId: usuario.id });
    return NextResponse.json(
      { erro: "Não foi possível remover a foto." },
      { status: 500 }
    );
  }
}
