import { NextResponse } from "next/server";
import { asc, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orderPhotos } from "@/db/schema";
import { obterUsuarioSessao } from "@/lib/session";
import { limparTexto } from "@/lib/sanitize";
import { logErro } from "@/lib/logger";
import {
  detectarTipoImagem,
  MAX_FOTOS_POR_OS,
  MAX_TAMANHO_FOTO_BYTES,
  sanitizarNomeArquivo,
  validarOrigemMesmaAplicacao,
} from "@/lib/fotos";

function extrairOrderId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const usuario = await obterUsuarioSessao();
  if (!usuario) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const orderId = extrairOrderId(id);
  if (!orderId) {
    return NextResponse.json({ erro: "Ordem inválida." }, { status: 400 });
  }

  try {
    const fotos = await db
      .select({
        id: orderPhotos.id,
        fileName: orderPhotos.fileName,
        mimeType: orderPhotos.mimeType,
        sizeBytes: orderPhotos.sizeBytes,
        caption: orderPhotos.caption,
        createdAt: orderPhotos.createdAt,
      })
      .from(orderPhotos)
      .where(eq(orderPhotos.orderId, orderId))
      .orderBy(asc(orderPhotos.createdAt), asc(orderPhotos.id));

    return NextResponse.json({
      fotos: fotos.map((f) => ({
        ...f,
        url: `/api/ordens/${orderId}/fotos/${f.id}`,
      })),
    });
  } catch (erro) {
    logErro("listarFotosOS", erro, { orderId, usuarioId: usuario.id });
    return NextResponse.json(
      { erro: "Não foi possível carregar as fotos." },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!validarOrigemMesmaAplicacao(req)) {
    return NextResponse.json({ erro: "Origem inválida." }, { status: 403 });
  }

  const usuario = await obterUsuarioSessao();
  if (!usuario) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const orderId = extrairOrderId(id);
  if (!orderId) {
    return NextResponse.json({ erro: "Ordem inválida." }, { status: 400 });
  }

  try {
    const [ordem] = await db
      .select({ id: orderItems.id })
      .from(orderItems)
      .where(eq(orderItems.id, orderId))
      .limit(1);
    if (!ordem) {
      return NextResponse.json(
        { erro: "Ordem de serviço não encontrada." },
        { status: 404 }
      );
    }

    const [{ total }] = await db
      .select({ total: count() })
      .from(orderPhotos)
      .where(eq(orderPhotos.orderId, orderId));
    if (Number(total) >= MAX_FOTOS_POR_OS) {
      return NextResponse.json(
        { erro: `Limite máximo de ${MAX_FOTOS_POR_OS} fotos por ordem atingido.` },
        { status: 400 }
      );
    }

    const formData = await req.formData();
    const arquivo = formData.get("file");
    if (!(arquivo instanceof File) || arquivo.size <= 0) {
      return NextResponse.json(
        { erro: "Selecione uma imagem válida." },
        { status: 400 }
      );
    }

    if (arquivo.size > MAX_TAMANHO_FOTO_BYTES) {
      return NextResponse.json(
        { erro: "A foto deve ter no máximo 4 MB." },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(await arquivo.arrayBuffer());
    const mimeType = detectarTipoImagem(buffer);
    if (!mimeType) {
      return NextResponse.json(
        { erro: "Formato inválido. Envie apenas JPG, PNG ou WebP." },
        { status: 400 }
      );
    }

    const captionBruta = formData.get("caption");
    const caption = limparTexto(captionBruta, 160) || null;
    const fileName = sanitizarNomeArquivo(arquivo.name, mimeType);
    const dataBase64 = buffer.toString("base64");

    const [salva] = await db
      .insert(orderPhotos)
      .values({
        orderId,
        fileName,
        mimeType,
        sizeBytes: buffer.byteLength,
        caption,
        dataBase64,
      })
      .returning({
        id: orderPhotos.id,
        fileName: orderPhotos.fileName,
        mimeType: orderPhotos.mimeType,
        sizeBytes: orderPhotos.sizeBytes,
        caption: orderPhotos.caption,
        createdAt: orderPhotos.createdAt,
      });

    return NextResponse.json(
      {
        foto: {
          ...salva,
          url: `/api/ordens/${orderId}/fotos/${salva.id}`,
        },
      },
      { status: 201 }
    );
  } catch (erro) {
    logErro("enviarFotoOS", erro, { orderId, usuarioId: usuario.id });
    return NextResponse.json(
      { erro: "Não foi possível salvar a foto." },
      { status: 500 }
    );
  }
}
