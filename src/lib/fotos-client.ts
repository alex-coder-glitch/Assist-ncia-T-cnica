import { MAX_TAMANHO_FOTO_BYTES } from "./fotos";

const MAX_DIMENSAO_PX = 1600;
const QUALIDADE_JPEG = 0.82;
const LIMITE_SEM_RECOMPRIMIR_BYTES = 1.2 * 1024 * 1024; // 1.2 MB

function carregarImagem(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível ler esta imagem."));
    };
    img.src = url;
  });
}

function canvasParaBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  qualidade: number
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, mimeType, qualidade));
}

/**
 * Redimensiona e comprime fotos grandes no navegador antes do envio
 * (ideal para fotos de celular que costumam ter 5–12 MB).
 */
export async function otimizarFotoParaEnvio(file: File): Promise<File> {
  const tiposSuportados = ["image/jpeg", "image/png", "image/webp"];
  if (!tiposSuportados.includes(file.type)) {
    throw new Error("Formato não suportado. Use JPG, PNG ou WebP.");
  }

  let img: HTMLImageElement;
  try {
    img = await carregarImagem(file);
  } catch {
    if (file.size <= MAX_TAMANHO_FOTO_BYTES) return file;
    throw new Error("Não foi possível processar a imagem selecionada.");
  }

  const maiorLado = Math.max(img.naturalWidth, img.naturalHeight);
  const precisaRedimensionar = maiorLado > MAX_DIMENSAO_PX;
  const precisaComprimir = file.size > LIMITE_SEM_RECOMPRIMIR_BYTES;

  if (!precisaRedimensionar && !precisaComprimir) {
    return file;
  }

  const escala = precisaRedimensionar ? MAX_DIMENSAO_PX / maiorLado : 1;
  const largura = Math.max(1, Math.round(img.naturalWidth * escala));
  const altura = Math.max(1, Math.round(img.naturalHeight * escala));

  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;

  ctx.drawImage(img, 0, 0, largura, altura);

  // Preserva WebP quando possível; usa JPEG para maior compatibilidade e menor tamanho
  const mimeDestino = file.type === "image/webp" ? "image/webp" : "image/jpeg";
  const blob = await canvasParaBlob(canvas, mimeDestino, QUALIDADE_JPEG);
  if (!blob) return file;

  // Se o arquivo final ficou maior que o original pequeno, mantém o original
  if (blob.size >= file.size && file.size <= MAX_TAMANHO_FOTO_BYTES) {
    return file;
  }

  if (blob.size > MAX_TAMANHO_FOTO_BYTES) {
    const blobMenor = await canvasParaBlob(canvas, "image/jpeg", 0.65);
    if (!blobMenor || blobMenor.size > MAX_TAMANHO_FOTO_BYTES) {
      throw new Error("A imagem ainda ficou acima de 4 MB após compressão.");
    }
    const nomeBase = file.name.replace(/\.[^.]+$/, "") || "foto";
    return new File([blobMenor], `${nomeBase}.jpg`, { type: "image/jpeg" });
  }

  const ext = mimeDestino === "image/webp" ? ".webp" : ".jpg";
  const nomeBase = file.name.replace(/\.[^.]+$/, "") || "foto";
  return new File([blob], `${nomeBase}${ext}`, { type: mimeDestino });
}
