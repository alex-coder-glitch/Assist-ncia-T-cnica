/**
 * Sanitiza todo texto que o usuário envia antes de exibir na tela.
 * Remove caracteres de controle, espaços nas bordas e limita o tamanho.
 * (O escape de HTML já é feito pelo React; aqui cortamos injeção de
 * controle, comandos de terminal e payloads absurdos.)
 */
export function limparTexto(valor: unknown, maxLen = 2000): string {
  if (typeof valor !== "string") return "";
  return valor
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[ \t]+/g, " ")
    .trim()
    .slice(0, maxLen);
}

export function limparEmail(valor: unknown): string {
  const email = limparTexto(valor, 254).toLowerCase();
  const valido = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  return valido ? email : "";
}

export function limparTelefone(valor: unknown): string {
  const digitos = limparTexto(valor, 40).replace(/\D/g, "");
  return digitos.length >= 8 && digitos.length <= 13 ? digitos : limparTexto(valor, 40);
}