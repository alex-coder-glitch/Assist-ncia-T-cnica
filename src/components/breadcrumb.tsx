import Link from "next/link";

export type ItemBreadcrumb = { rotulo: string; href?: string };

/** Breadcrumb padrão das páginas de produtos/serviços. */
export default function Breadcrumb({ itens }: { itens: ItemBreadcrumb[] }) {
  return (
    <nav aria-label="Trilha de navegação" className="mb-4 sm:mb-6">
      <ol className="flex flex-wrap items-center gap-2 text-sm text-texto-suave">
        <li>
          <Link href="/gestao" className="hover:text-texto">
            Gestão
          </Link>
        </li>
        {itens.map((item, i) => (
          <li key={`${item.rotulo}-${i}`} className="flex items-center gap-2">
            <span aria-hidden>/</span>
            {item.href ? (
              <Link href={item.href} className="hover:text-texto">
                {item.rotulo}
              </Link>
            ) : (
              <span aria-current="page" className="text-texto">
                {item.rotulo}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}