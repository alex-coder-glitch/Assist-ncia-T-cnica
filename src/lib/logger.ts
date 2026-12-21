import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

const LOG_DIR = path.resolve(process.cwd(), "logs");
const LOG_FILE = path.join(LOG_DIR, "app.log");

/**
 * Guarda o erro completo no log do sistema (arquivo + console).
 * O usuário nunca vê detalhes; use MensagensGenericas para o que exibir.
 */
export function logErro(
  contexto: string,
  erro: unknown,
  dados?: Record<string, unknown>
): void {
  const registro = {
    data: new Date().toISOString(),
    contexto,
    mensagem: erro instanceof Error ? erro.message : String(erro),
    stack: erro instanceof Error ? erro.stack : undefined,
    dados: dados ?? undefined,
  };
  console.error(`[ERRO][${contexto}]`, registro);
  mkdir(LOG_DIR, { recursive: true })
    .then(() => appendFile(LOG_FILE, JSON.stringify(registro) + "\n"))
    .catch(() => {});
}

export const MensagensGenericas = {
  operacaoFalhou: "Não foi possível concluir a operação. Tente novamente.",
  credenciaisInvalidas: "E-mail ou senha incorretos.",
  acessoNegado: "Acesso não autorizado.",
  dadosInvalidos: "Verifique os campos e tente novamente.",
} as const;