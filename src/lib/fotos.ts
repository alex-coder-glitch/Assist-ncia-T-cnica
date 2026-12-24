export const MAX_FOTOS_POR_OS = 12;
export const MAX_TAMANHO_FOTO_BYTES = 4 * 1024 * 1024; // 4 MB
export const TIPOS_IMAGEM_ACEITOS = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type TipoImagemAceito = (typeof TIPOS_IMAGEM_ACEITOS)[number];

/** Detecta o tipo real da imagem pelos magic bytes (não confia no header MIME). */
export function detectarTipoImagem(bytes: Uint8Array): TipoImagemAceito | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export function extensaoParaTipo(mimeType: TipoImagemAceito): string {
  switch (mimeType) {
    case "image/png":
      return ".png";
    case "image/webp":
      return ".webp";
    default:
      return ".jpg";
  }
}

export function sanitizarNomeArquivo(
  nomeOriginal: string,
  mimeType: TipoImagemAceito
): string {
  const semPasta = (nomeOriginal || "foto").split(/[\\/]/).pop() ?? "foto";
  const base = semPasta
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);
  const nomeSeguro = base || "foto";
  return `${nomeSeguro}${extensaoParaTipo(mimeType)}`;
}

/**
 * Defesa CSRF para rotas mutáveis autenticadas por cookie:
 * confere se Origin (quando enviado) corresponde ao host da requisição
 * ou se um header customizado X-Requested-With foi incluído.
 */
export function validarOrigemMesmaAplicacao(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) {
    return req.headers.get("x-requested-with") !== null;
  }

  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }

  const forwardedHost = req.headers.get("x-forwarded-host");
  const hostHeader = req.headers.get("host");
  const hostsPermitidos = new Set<string>();

  if (forwardedHost) {
    for (const h of forwardedHost.split(",")) {
      const limpo = h.trim().toLowerCase();
      if (limpo) hostsPermitidos.add(limpo);
    }
  }
  if (hostHeader) {
    hostsPermitidos.add(hostHeader.trim().toLowerCase());
  }

  try {
    hostsPermitidos.add(new URL(req.url).host.toLowerCase());
  } catch {
    // ignore malformed URL
  }

  return hostsPermitidos.has(originHost);
}
