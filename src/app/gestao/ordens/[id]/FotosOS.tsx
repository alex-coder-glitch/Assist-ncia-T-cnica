"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/toast";
import { MAX_FOTOS_POR_OS } from "@/lib/fotos";
import { otimizarFotoParaEnvio } from "@/lib/fotos-client";

export type FotoOSItem = {
  id: number;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  caption: string | null;
  createdAt: string;
  url: string;
};

function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function FotosOS({
  orderId,
  fotosIniciais,
}: {
  orderId: number;
  fotosIniciais: FotoOSItem[];
}) {
  const toast = useToast();
  const router = useRouter();
  const [fotos, setFotos] = useState<FotoOSItem[]>(fotosIniciais);
  const [legenda, setLegenda] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [progresso, setProgresso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [indiceAtivo, setIndiceAtivo] = useState<number | null>(null);
  const [confirmarExcluirId, setConfirmarExcluirId] = useState<number | null>(
    null
  );
  const [excluindoId, setExcluindoId] = useState<number | null>(null);

  const inputGaleriaRef = useRef<HTMLInputElement>(null);
  const inputCameraRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (indiceAtivo === null) return;
    function aoTeclar(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIndiceAtivo(null);
      } else if (e.key === "ArrowRight") {
        setIndiceAtivo((i) =>
          i === null ? null : (i + 1) % Math.max(1, fotos.length)
        );
      } else if (e.key === "ArrowLeft") {
        setIndiceAtivo((i) =>
          i === null
            ? null
            : (i - 1 + Math.max(1, fotos.length)) % Math.max(1, fotos.length)
        );
      }
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [indiceAtivo, fotos.length]);

  const restantes = Math.max(0, MAX_FOTOS_POR_OS - fotos.length);
  const fotoAtiva = indiceAtivo !== null ? fotos[indiceAtivo] ?? null : null;

  async function enviarArquivos(lista: FileList | null) {
    if (!lista || lista.length === 0) return;
    setErro(null);

    if (restantes <= 0) {
      const msg = `Limite máximo de ${MAX_FOTOS_POR_OS} fotos por ordem atingido.`;
      setErro(msg);
      toast(msg, "erro");
      return;
    }

    const selecionados = Array.from(lista).slice(0, restantes);
    const ignorados = lista.length - selecionados.length;

    setEnviando(true);
    let enviadas = 0;
    let ultimoErro: string | null = null;
    const novasFotos: FotoOSItem[] = [];

    try {
      for (let i = 0; i < selecionados.length; i++) {
        const bruto = selecionados[i];
        setProgresso(
          `Enviando foto ${i + 1} de ${selecionados.length}…`
        );
        try {
          const otimizada = await otimizarFotoParaEnvio(bruto);
          const fd = new FormData();
          fd.append("file", otimizada);
          if (legenda.trim()) {
            fd.append("caption", legenda.trim());
          }
          const resp = await fetch(`/api/ordens/${orderId}/fotos`, {
            method: "POST",
            headers: { "X-Requested-With": "TechAssist" },
            body: fd,
          });
          const dados = await resp.json().catch(() => null);
          if (!resp.ok || !dados?.foto) {
            ultimoErro =
              dados?.erro ?? "Não foi possível enviar uma das fotos.";
            continue;
          }
          novasFotos.push(dados.foto as FotoOSItem);
          enviadas++;
        } catch (err) {
          ultimoErro =
            err instanceof Error
              ? err.message
              : "Não foi possível enviar uma das fotos.";
        }
      }

      if (novasFotos.length > 0) {
        setFotos((prev) => [...prev, ...novasFotos]);
        setLegenda("");
        toast(
          enviadas === 1
            ? "Foto adicionada à ordem."
            : `${enviadas} fotos adicionadas à ordem.`
        );
        router.refresh();
      }

      if (ignorados > 0) {
        const msgLimite = `${ignorados} foto(s) ignorada(s) pelo limite de ${MAX_FOTOS_POR_OS} fotos.`;
        setErro(msgLimite);
        toast(msgLimite, "erro");
      } else if (ultimoErro) {
        setErro(ultimoErro);
        if (enviadas === 0) toast(ultimoErro, "erro");
      }
    } finally {
      setEnviando(false);
      setProgresso(null);
      if (inputGaleriaRef.current) inputGaleriaRef.current.value = "";
      if (inputCameraRef.current) inputCameraRef.current.value = "";
    }
  }

  async function excluirFoto(fotoId: number) {
    setExcluindoId(fotoId);
    setErro(null);
    try {
      const resp = await fetch(`/api/ordens/${orderId}/fotos/${fotoId}`, {
        method: "DELETE",
        headers: { "X-Requested-With": "TechAssist" },
      });
      const dados = await resp.json().catch(() => null);
      if (!resp.ok) {
        toast(dados?.erro ?? "Não foi possível remover a foto.", "erro");
        return;
      }
      setFotos((prev) => prev.filter((f) => f.id !== fotoId));
      setConfirmarExcluirId(null);
      if (fotoAtiva?.id === fotoId) {
        setIndiceAtivo(null);
      }
      toast("Foto removida.");
      router.refresh();
    } catch {
      toast("Não foi possível remover a foto.", "erro");
    } finally {
      setExcluindoId(null);
    }
  }

  return (
    <section className="rounded-2xl border border-borda bg-superficie/50 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold">Fotos do equipamento</h2>
          <p className="mt-1 text-sm text-texto-suave">
            Registre o estado na entrada, defeitos encontrados ou o reparo concluído.
          </p>
        </div>
        <span className="rounded-lg border border-borda bg-fundo px-2.5 py-1 text-xs font-medium text-texto-suave">
          {fotos.length} / {MAX_FOTOS_POR_OS}
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-center">
        <input
          type="text"
          value={legenda}
          onChange={(e) => setLegenda(e.target.value)}
          maxLength={160}
          disabled={enviando || restantes <= 0}
          placeholder="Legenda opcional (ex.: tela trincada na entrada)"
          className="w-full min-w-0 rounded-lg border border-borda bg-fundo px-3 py-2.5 text-sm outline-none focus:border-primaria disabled:opacity-60"
        />

        <input
          ref={inputGaleriaRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          onChange={(e) => enviarArquivos(e.target.files)}
        />
        <input
          ref={inputCameraRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="sr-only"
          onChange={(e) => enviarArquivos(e.target.files)}
        />

        <button
          type="button"
          disabled={enviando || restantes <= 0}
          onClick={() => inputGaleriaRef.current?.click()}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primaria px-4 py-2.5 text-sm font-semibold text-fundo transition-transform hover:scale-[1.02] hover:bg-primaria-forte disabled:opacity-60 sm:w-auto"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          {enviando ? "Enviando…" : "Adicionar foto"}
        </button>

        <button
          type="button"
          disabled={enviando || restantes <= 0}
          onClick={() => inputCameraRef.current?.click()}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-borda bg-fundo px-4 py-2.5 text-sm font-medium text-texto transition-colors hover:bg-superficie disabled:opacity-60 sm:w-auto"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
          Câmera
        </button>
      </div>

      {progresso ? (
        <p className="mt-3 text-xs font-medium text-primaria">{progresso}</p>
      ) : null}

      {erro ? (
        <p className="fundo-erro borda-erro texto-erro mt-3 rounded-lg border px-3 py-2 text-sm">
          {erro}
        </p>
      ) : null}

      {fotos.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-borda bg-fundo/40 px-4 py-8 text-center">
          <p className="text-sm text-texto-suave">
            Nenhuma foto anexada a esta ordem ainda.
          </p>
          <p className="mt-1 text-xs text-texto-suave">
            Aceita JPG, PNG ou WebP (até 4 MB por foto, máximo {MAX_FOTOS_POR_OS}).
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {fotos.map((foto, idx) => (
            <figure
              key={foto.id}
              className="group overflow-hidden rounded-xl border border-borda bg-fundo/60"
            >
              <button
                type="button"
                onClick={() => setIndiceAtivo(idx)}
                className="relative block aspect-square w-full overflow-hidden bg-superficie focus:outline-none focus:ring-2 focus:ring-primaria"
                aria-label={`Ampliar ${foto.caption || foto.fileName}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={foto.url}
                  alt={foto.caption || `Foto ${idx + 1} da ordem de serviço`}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                />
              </button>
              <figcaption className="p-2.5 text-xs">
                <p className="truncate font-medium text-texto" title={foto.caption || foto.fileName}>
                  {foto.caption || foto.fileName}
                </p>
                <p className="mt-0.5 text-[11px] text-texto-suave">
                  {formatarTamanho(foto.sizeBytes)} •{" "}
                  {new Date(foto.createdAt).toLocaleDateString("pt-BR")}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <a
                    href={`${foto.url}?download=1`}
                    className="text-[11px] font-medium text-primaria hover:underline"
                  >
                    Baixar
                  </a>
                  {confirmarExcluirId === foto.id ? (
                    <span className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={excluindoId === foto.id}
                        onClick={() => excluirFoto(foto.id)}
                        className="rounded border border-erro/60 px-1.5 py-0.5 text-[11px] font-semibold texto-erro hover:bg-erro/10 disabled:opacity-60"
                      >
                        {excluindoId === foto.id ? "…" : "Confirmar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmarExcluirId(null)}
                        className="text-[11px] text-texto-suave hover:text-texto"
                      >
                        Cancelar
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmarExcluirId(foto.id)}
                      className="text-[11px] text-texto-suave hover:texto-erro"
                    >
                      Remover
                    </button>
                  )}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {fotoAtiva && indiceAtivo !== null ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visualização da foto"
          onClick={() => setIndiceAtivo(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-borda bg-fundo shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-borda px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-texto">
                  {fotoAtiva.caption || fotoAtiva.fileName}
                </p>
                <p className="text-xs text-texto-suave">
                  Foto {indiceAtivo + 1} de {fotos.length} •{" "}
                  {formatarTamanho(fotoAtiva.sizeBytes)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={`${fotoAtiva.url}?download=1`}
                  className="rounded-lg border border-borda px-3 py-1.5 text-xs font-medium text-texto hover:bg-superficie"
                >
                  Baixar
                </a>
                <button
                  type="button"
                  onClick={() => setIndiceAtivo(null)}
                  aria-label="Fechar visualização"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-borda text-texto hover:bg-superficie"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center bg-black/40 p-2 sm:p-4">
              {fotos.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setIndiceAtivo(
                      (indiceAtivo - 1 + fotos.length) % fotos.length
                    )
                  }
                  aria-label="Foto anterior"
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-borda bg-fundo/80 px-3 py-2 text-lg text-texto hover:bg-superficie"
                >
                  ‹
                </button>
              ) : null}

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fotoAtiva.url}
                alt={fotoAtiva.caption || fotoAtiva.fileName}
                className="max-h-[72vh] max-w-full rounded-lg object-contain"
              />

              {fotos.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setIndiceAtivo((indiceAtivo + 1) % fotos.length)
                  }
                  aria-label="Próxima foto"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-borda bg-fundo/80 px-3 py-2 text-lg text-texto hover:bg-superficie"
                >
                  ›
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
