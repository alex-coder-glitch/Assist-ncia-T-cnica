/** Esqueletos de carregamento: página, listas e tabelas. */

export function SkeletonLinha({
  largura = "w-full",
  altura = "h-4",
}: {
  largura?: string;
  altura?: string;
}) {
  return <div className={`skeleton ${largura} ${altura}`} />;
}

export function SkeletonLista({ linhas = 4 }: { linhas?: number }) {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Carregando">
      {Array.from({ length: linhas }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-borda bg-superficie/40 p-6"
        >
          <SkeletonLinha largura="w-1/3" altura="h-5" />
          <div className="mt-3">
            <SkeletonLinha largura="w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonTabela({ linhas = 6, colunas = 5 }: { linhas?: number; colunas?: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-borda" aria-busy="true" aria-label="Carregando tabela">
      <div className="grid gap-4 border-b border-borda bg-superficie/60 px-5 py-4" style={{ gridTemplateColumns: `repeat(${colunas}, 1fr)` }}>
        {Array.from({ length: colunas }).map((_, i) => (
          <SkeletonLinha key={i} largura="w-3/4" altura="h-3" />
        ))}
      </div>
      {Array.from({ length: linhas }).map((_, i) => (
        <div
          key={i}
          className="grid items-center gap-4 border-b border-borda px-5 py-4"
          style={{ gridTemplateColumns: `repeat(${colunas}, 1fr)` }}
        >
          {Array.from({ length: colunas }).map((_, j) => (
            <SkeletonLinha key={j} largura="w-4/5" altura="h-4" />
          ))}
        </div>
      ))}
    </div>
  );
}