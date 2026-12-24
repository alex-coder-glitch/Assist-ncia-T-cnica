"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { criarOS, type EstadoOS } from "@/app/gestao/ordens/actions";
import { PRIORIDADES, TIPOS_EQUIPAMENTO } from "@/lib/constantes";
import { MAX_FOTOS_POR_OS } from "@/lib/fotos";
import { otimizarFotoParaEnvio } from "@/lib/fotos-client";

type ServicoCatalogo = { id: number; name: string; basePrice: string };

type FotoPendente = {
  id: string;
  file: File;
  previewUrl: string;
  caption: string;
};

export default function FormNovaOS({ servicos }: { servicos: ServicoCatalogo[] }) {
  const [equipamento, setEquipamento] = useState("");
  const [servico, setServico] = useState("");
  const [estado, setEstado] = useState<EstadoOS>(null);
  const [orderId, setOrderId] = useState<number | null>(null);
  const [fotos, setFotos] = useState<FotoPendente[]>([]);
  const [statusUpload, setStatusUpload] = useState<string | null>(null);
  const [avisoFotos, setAvisoFotos] = useState<string | null>(null);
  const [enviando, iniciar] = useTransition();

  const inputGaleriaRef = useRef<HTMLInputElement>(null);
  const inputCameraRef = useRef<HTMLInputElement>(null);
  const fotosRef = useRef<FotoPendente[]>([]);

  useEffect(() => {
    fotosRef.current = fotos;
  }, [fotos]);

  useEffect(() => {
    return () => {
      for (const f of fotosRef.current) {
        URL.revokeObjectURL(f.previewUrl);
      }
    };
  }, []);

  function adicionarFotos(lista: FileList | null) {
    if (!lista || lista.length === 0) return;
    setAvisoFotos(null);

    const restantes = Math.max(0, MAX_FOTOS_POR_OS - fotos.length);
    if (restantes <= 0) {
      setAvisoFotos(`Limite máximo de ${MAX_FOTOS_POR_OS} fotos por ordem atingido.`);
      return;
    }

    const selecionadas = Array.from(lista).filter((f) =>
      ["image/jpeg", "image/png", "image/webp"].includes(f.type)
    );
    if (selecionadas.length < lista.length) {
      setAvisoFotos("Alguns arquivos foram ignorados. Use apenas JPG, PNG ou WebP.");
    }

    const permitidas = selecionadas.slice(0, restantes);
    if (selecionadas.length > restantes) {
      setAvisoFotos(`Apenas as primeiras ${restantes} foto(s) foram adicionadas (limite de ${MAX_FOTOS_POR_OS}).`);
    }

    const novas: FotoPendente[] = permitidas.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      caption: "",
    }));
    setFotos((prev) => [...prev, ...novas]);

    if (inputGaleriaRef.current) inputGaleriaRef.current.value = "";
    if (inputCameraRef.current) inputCameraRef.current.value = "";
  }

  function removerFoto(id: string) {
    setFotos((prev) => {
      const alvo = prev.find((f) => f.id === id);
      if (alvo) URL.revokeObjectURL(alvo.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
  }

  function atualizarLegenda(id: string, caption: string) {
    setFotos((prev) =>
      prev.map((f) => (f.id === id ? { ...f, caption } : f))
    );
  }

  function limparFotos() {
    for (const f of fotos) {
      URL.revokeObjectURL(f.previewUrl);
    }
    setFotos([]);
  }

  if (orderId) {
    return (
      <div className="borda-ok fundo-ok rounded-2xl border p-6 text-center">
        <h2 className="text-lg font-semibold">Ordem de serviço criada!</h2>
        <p className="mt-2 text-sm text-texto-suave">
          A OS foi registrada com sucesso. Você pode visualizar os detalhes agora.
        </p>
        {avisoFotos ? (
          <p className="fundo-erro borda-erro texto-erro mx-auto mt-4 max-w-md rounded-lg border px-3 py-2 text-xs">
            {avisoFotos}
          </p>
        ) : null}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={`/gestao/ordens/${orderId}`}
            className="rounded-xl bg-primaria px-5 py-2.5 font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte"
          >
            Ver ordem de serviço
          </Link>
          <button
            type="button"
            onClick={() => {
              setOrderId(null);
              setAvisoFotos(null);
              setEstado(null);
            }}
            className="rounded-xl border border-borda px-5 py-2.5 font-semibold text-texto-suave transition-colors hover:bg-superficie"
          >
            Criar outra OS
          </button>
        </div>
      </div>
    );
  }

  async function aoEnviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const fotosParaEnviar = [...fotos];
    setAvisoFotos(null);
    setStatusUpload(null);

    iniciar(async () => {
      let r: EstadoOS = null;
      try {
        r = await criarOS(null, fd);
      } catch {
        setEstado({
          erro: "Não foi possível enviar o formulário. Atualize a página e tente novamente.",
        });
        return;
      }
      setEstado(r);
      if (!r?.ok || !r.orderId) return;

      let falhas = 0;
      if (fotosParaEnviar.length > 0) {
        for (let i = 0; i < fotosParaEnviar.length; i++) {
          const item = fotosParaEnviar[i];
          setStatusUpload(
            `Enviando foto ${i + 1} de ${fotosParaEnviar.length}…`
          );
          try {
            const otimizada = await otimizarFotoParaEnvio(item.file);
            const fotoFd = new FormData();
            fotoFd.append("file", otimizada);
            if (item.caption.trim()) {
              fotoFd.append("caption", item.caption.trim());
            }
            const resp = await fetch(`/api/ordens/${r.orderId}/fotos`, {
              method: "POST",
              headers: { "X-Requested-With": "TechAssist" },
              body: fotoFd,
            });
            if (!resp.ok) falhas++;
          } catch {
            falhas++;
          }
        }
        setStatusUpload(null);
        limparFotos();
      }

      if (falhas > 0) {
        setAvisoFotos(
          `${falhas} foto(s) não puderam ser enviadas agora. Você pode adicioná-las na página da ordem.`
        );
      }
      setOrderId(r.orderId);
    });
  }

  return (
    <form onSubmit={aoEnviar} className="grid gap-5 md:grid-cols-2">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Nome do cliente</span>
        <input name="nomeCliente" required maxLength={120} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Telefone</span>
        <input name="telefone" required maxLength={40} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm md:col-span-2">
        <span className="text-texto-suave">E-mail (opcional)</span>
        <input name="email" type="email" maxLength={254} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">
          Tipo de equipamento <span className="texto-erro">*</span>
        </span>
        <select
          name="equipamento"
          required
          value={equipamento}
          onChange={(e) => setEquipamento(e.target.value)}
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        >
          <option value="" disabled>Selecione…</option>
          {TIPOS_EQUIPAMENTO.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Marca</span>
        <input
          name="brand"
          maxLength={60}
          placeholder="Ex.: Samsung, Apple, Dell"
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Modelo</span>
        <input
          name="model"
          maxLength={80}
          placeholder="Ex.: Galaxy A54, Inspiron 15"
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Nº de série (opcional)</span>
        <input name="serial" maxLength={80} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm md:col-span-2">
        <span className="text-texto-suave">
          Defeito relatado <span className="texto-erro">*</span>
        </span>
        <textarea name="relato" required rows={3} maxLength={1500} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Serviço do catálogo (opcional)</span>
        <select
          name="serviceItemId"
          value={servico}
          onChange={(e) => setServico(e.target.value)}
          className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria"
        >
          <option value="">Sem serviço ligado</option>
          {servicos.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Prioridade</span>
        <select name="prioridade" defaultValue="NORMAL" className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria">
          {PRIORIDADES.map((p) => (
            <option key={p.valor} value={p.valor}>{p.rotulo}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Valor previsto (R$)</span>
        <input name="estimatedCost" inputMode="decimal" className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-texto-suave">Previsão de entrega</span>
        <input name="expectedDate" type="date" className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm md:col-span-2">
        <span className="text-texto-suave">Anotações internas (opcional)</span>
        <textarea name="internalNotes" rows={2} maxLength={4000} className="rounded-lg border border-borda bg-fundo px-3 py-2.5 outline-none focus:border-primaria" />
      </label>

      <div className="rounded-xl border border-borda bg-fundo/50 p-4 md:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-texto">
              Fotos do equipamento (opcional)
            </p>
            <p className="text-xs text-texto-suave">
              JPG, PNG ou WebP • até {MAX_FOTOS_POR_OS} fotos
            </p>
          </div>
          <span className="text-xs text-texto-suave">
            {fotos.length} / {MAX_FOTOS_POR_OS}
          </span>
        </div>

        <input
          ref={inputGaleriaRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          onChange={(e) => adicionarFotos(e.target.files)}
        />
        <input
          ref={inputCameraRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="sr-only"
          onChange={(e) => adicionarFotos(e.target.files)}
        />

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={enviando || fotos.length >= MAX_FOTOS_POR_OS}
            onClick={() => inputGaleriaRef.current?.click()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-borda bg-superficie px-4 py-2 text-sm font-medium text-texto transition-colors hover:bg-superficie-forte disabled:opacity-60 sm:w-auto"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Selecionar fotos
          </button>
          <button
            type="button"
            disabled={enviando || fotos.length >= MAX_FOTOS_POR_OS}
            onClick={() => inputCameraRef.current?.click()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-borda bg-fundo px-4 py-2 text-sm font-medium text-texto transition-colors hover:bg-superficie disabled:opacity-60 sm:w-auto"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Tirar foto
          </button>
        </div>

        {avisoFotos ? (
          <p className="mt-3 text-xs texto-erro">{avisoFotos}</p>
        ) : null}

        {fotos.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {fotos.map((f, idx) => (
              <div
                key={f.id}
                className="overflow-hidden rounded-lg border border-borda bg-superficie/40"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-superficie">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={f.previewUrl}
                    alt={`Prévia da foto ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    disabled={enviando}
                    onClick={() => removerFoto(f.id)}
                    aria-label={`Remover foto ${idx + 1}`}
                    className="absolute right-1.5 top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-xs text-white hover:bg-erro"
                  >
                    ✕
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={160}
                  value={f.caption}
                  disabled={enviando}
                  onChange={(e) => atualizarLegenda(f.id, e.target.value)}
                  placeholder="Legenda opcional"
                  className="w-full border-t border-borda bg-fundo px-2.5 py-2 text-xs outline-none focus:border-primaria"
                />
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {estado?.erro ? (
        <p className="fundo-erro borda-erro texto-erro rounded-lg border px-3 py-2 text-sm md:col-span-2">
          {estado.erro}
        </p>
      ) : null}
      {statusUpload ? (
        <p className="text-sm font-medium text-primaria md:col-span-2">
          {statusUpload}
        </p>
      ) : null}
      <div className="md:col-span-2">
        <button
          type="submit"
          disabled={enviando}
          className="w-full rounded-xl bg-primaria px-6 py-2.5 font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte disabled:opacity-60 sm:w-auto"
        >
          {enviando
            ? statusUpload ?? "Criando…"
            : "Criar ordem de serviço"}
        </button>
      </div>
    </form>
  );
}

