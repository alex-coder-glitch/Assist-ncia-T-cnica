"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import MenuKebab from "@/components/menu-kebab";
import { excluirCliente } from "@/app/gestao/clientes/actions";
import { useToast } from "@/components/toast";

export default function AcoesCliente({ clientId }: { clientId: number }) {
  const [pendente, iniciar] = useTransition();
  const toast = useToast();
  const router = useRouter();

  function aoExcluir() {
    if (!window.confirm("Excluir este cliente? Não dá para desfazer.")) return;
    iniciar(async () => {
      const r = await excluirCliente(clientId);
      if (r?.ok) {
        toast("Cliente excluído.");
        router.refresh();
      } else {
        toast(r?.erro ?? "Algo deu errado.", "erro");
      }
    });
  }

  return <MenuKebab itens={[{ rotulo: "Excluir", aoClicar: aoExcluir, perigoso: true }]} />;
}