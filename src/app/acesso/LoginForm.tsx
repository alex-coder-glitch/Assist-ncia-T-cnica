"use client";

import { useActionState } from "react";
import { entrar, type EstadoLogin } from "@/app/acesso/actions";

export default function LoginForm() {
  const [estado, action, carregando] = useActionState<EstadoLogin, FormData>(
    entrar,
    null
  );

  return (
    <form action={action} className="flex w-full max-w-sm flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-texto-suave">E-mail</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          className="campo"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-texto-suave">Senha</span>
        <input
          name="senha"
          type="password"
          required
          autoComplete="current-password"
          className="campo"
        />
      </label>
      {estado?.erro ? (
        <p className="fundo-erro borda-erro texto-erro rounded-lg border px-3 py-2 text-sm">
          {estado.erro}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={carregando}
        className="rounded-lg bg-primaria px-4 py-2 font-medium text-fundo transition-transform hover:scale-[1.03] disabled:opacity-60"
      >
        {carregando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}