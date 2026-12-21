export const STATUS_ORDEM = [
  { valor: "ABERTA", rotulo: "Aberta" },
  { valor: "EM_ANALISE", rotulo: "Em análise" },
  { valor: "AGUARDANDO_PECA", rotulo: "Aguardando peça" },
  { valor: "EM_REPARO", rotulo: "Em reparo" },
  { valor: "PRONTO", rotulo: "Pronto p/ retirada" },
  { valor: "ENTREGUE", rotulo: "Entregue" },
  { valor: "CANCELADA", rotulo: "Cancelada" },
] as const;

export const PRIORIDADES = [
  { valor: "NORMAL", rotulo: "Normal" },
  { valor: "ALTA", rotulo: "Alta" },
  { valor: "URGENTE", rotulo: "Urgente" },
] as const;

export const TIPOS_EQUIPAMENTO = [
  "Notebook",
  "Smartphone",
  "Desktop",
  "Tablet",
  "Impressora",
  "Outro",
] as const;

export const STATUS_PAGAMENTO = [
  { valor: "PENDENTE", rotulo: "Pendente" },
  { valor: "APROVADO", rotulo: "Aprovado" },
  { valor: "RECUSADO", rotulo: "Recusado" },
  { valor: "PAGO", rotulo: "Pago" },
  { valor: "CANCELADO", rotulo: "Cancelado" },
] as const;

export const METODOS_PAGAMENTO = [
  { valor: "PIX", rotulo: "PIX" },
  { valor: "DINHEIRO", rotulo: "Dinheiro" },
  { valor: "CARTAO_CREDITO", rotulo: "Cartão de crédito" },
  { valor: "CARTAO_DEBITO", rotulo: "Cartão de débito" },
  { valor: "BOLETO", rotulo: "Boleto" },
  { valor: "TRANSFERENCIA", rotulo: "Transferência" },
] as const;

export function rotuloPagamento(valor: string): string {
  return STATUS_PAGAMENTO.find((s) => s.valor === valor)?.rotulo ?? valor;
}

export function rotuloMetodoPagamento(valor: string | null): string {
  if (!valor) return "—";
  return METODOS_PAGAMENTO.find((m) => m.valor === valor)?.rotulo ?? valor;
}

export function rotuloStatus(valor: string): string {
  return STATUS_ORDEM.find((s) => s.valor === valor)?.rotulo ?? valor;
}

export function corStatus(valor: string): string {
  switch (valor) {
    case "PRONTO":
      return "borda-ok fundo-ok texto-ok";
    case "ENTREGUE":
      return "border-borda bg-superficie-forte text-texto-suave";
    case "CANCELADA":
      return "borda-erro fundo-erro texto-erro";
    case "EM_REPARO":
      return "border-primaria/40 bg-primaria/15 text-primaria";
    default:
      return "bg-superficie-forte text-texto-suave border-borda";
  }
}