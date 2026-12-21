"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { salvarConfiguracoes, type EstadoConfiguracoes } from "./actions";
import { useToast } from "@/components/toast";

export default function FormularioConfiguracoes({
  name,
  phone,
  email,
  address,
}: {
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
}) {
  const toast = useToast();
  const router = useRouter();
  const jaAvisado = useRef(false);

  const [estado, action, salvando] = useActionState<EstadoConfiguracoes, FormData>(
    async (prev: EstadoConfiguracoes, fd: FormData) => {
      const r = await salvarConfiguracoes(prev, fd);
      if (r?.ok && !jaAvisado.current) {
        jaAvisado.current = true;
        toast("Configurações salvas.");
        router.refresh();
      } else if (r?.erro) {
        toast(r.erro, "erro");
      }
      return r;
    },
    null
  );

  useEffect(() => {
    if (estado?.ok) jaAvisado.current = false;
  }, [estado]);

  return (
    <form action={action} className="grid gap-4">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Nome da assistência *</span>
        <input
          name="name"
          required
          maxLength={60}
          defaultValue={name}
          placeholder="Ex.: TechAssist"
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Telefone</span>
        <input
          name="phone"
          type="tel"
          maxLength={40}
          defaultValue={phone ?? ""}
          placeholder="(00) 00000-0000"
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">E-mail</span>
        <input
          name="email"
          type="email"
          maxLength={254}
          defaultValue={email ?? ""}
          placeholder="contato@exemplo.com"
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Endereço</span>
        <input
          name="address"
          maxLength={200}
          defaultValue={address ?? ""}
          placeholder="Rua, número, bairro, cidade"
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        />
      </label>
      {estado?.erro ? (
        <p className="fundo-erro borda-erro texto-erro rounded-lg border px-3 py-2 text-sm">
          {estado.erro}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={salvando}
        className="rounded-xl bg-primaria px-6 py-2.5 font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte disabled:opacity-60"
      >
        {salvando ? "Salvando…" : "Salvar configurações"}
      </button>
    </form>
  );
}
