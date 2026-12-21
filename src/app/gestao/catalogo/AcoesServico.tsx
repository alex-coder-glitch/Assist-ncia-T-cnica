"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import MenuKebab from "@/components/menu-kebab";
import { alternarServico, excluirServico } from "@/app/gestao/catalogo/actions";
import { useToast } from "@/components/toast";

export default function AcoesServico({
  servicoId,
  ativo,
}: {
  servicoId: number;
  ativo: boolean;
}) {
  const [pendente, iniciar] = useTransition();
  const toast = useToast();
  const router = useRouter();

  function rodar(acao: () => Promise<{ ok?: boolean; erro?: string } | null>, sucesso: string) {
    if (pendente) return;
    iniciar(async () => {
      const r = await acao();
      if (r?.ok) {
        toast(sucesso);
        router.refresh();
      } else {
        toast(r?.erro ?? "Algo deu errado.", "erro");
      }
    });
  }

  function aoExcluir() {
    if (!window.confirm("Remover este serviço do catálogo?")) return;
    rodar(() => excluirServico(servicoId), "Serviço removido.");
  }

  return (
    <MenuKebab
      itens={[
        {
          rotulo: ativo ? "Desativar" : "Ativar",
          aoClicar: () => rodar(() => alternarServico(servicoId), "Status atualizado."),
        },
        { rotulo: "Excluir", aoClicar: aoExcluir, perigoso: true },
      ]}
    />
  );
}