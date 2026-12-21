"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import MenuKebab from "@/components/menu-kebab";
import { excluirOS } from "@/app/gestao/actions";
import { useToast } from "@/components/toast";

/** Menu kebab da linha da tabela: ver, atualizar e deletar. */
export default function AcoesOrdem({ orderId }: { orderId: number }) {
  const [, iniciar] = useTransition();
  const toast = useToast();
  const router = useRouter();

  function aoExcluir() {
    if (!window.confirm("Excluir esta ordem de serviço? Não dá para desfazer.")) {
      return;
    }
    iniciar(async () => {
      const r = await excluirOS(orderId);
      if (r?.ok) {
        toast("Ordem excluída.");
        router.refresh();
      } else {
        toast(r?.erro ?? "Algo deu errado.", "erro");
      }
    });
  }

  return (
    <MenuKebab
      itens={[
        {
          rotulo: "Ver detalhes",
          aoClicar: () => router.push(`/gestao/ordens/${orderId}`),
        },
        { rotulo: "Excluir", aoClicar: aoExcluir, perigoso: true },
      ]}
    />
  );
}

export function LinkNovaOS() {
  return (
    <Link
      href="/gestao/ordens/nova"
      className="rounded-lg bg-primaria px-4 py-2 text-sm font-semibold text-fundo transition-transform hover:scale-105 hover:bg-primaria-forte"
    >
      Nova ordem
    </Link>
  );
}