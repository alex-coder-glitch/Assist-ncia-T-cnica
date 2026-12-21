import { prisma } from "@/lib/db";

export type Configuracoes = {
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
};

const PADRAO: Configuracoes = {
  name: "TechAssist",
  phone: null,
  email: null,
  address: null,
};

/** Retorna as configurações da assistência (singleton id=1), com padrão seguro. */
export async function obterConfiguracoes(): Promise<Configuracoes> {
  try {
    const registro = await prisma.settings.findUnique({ where: { id: 1 } });
    if (!registro) return { ...PADRAO };
    return {
      name: registro.name?.trim() || PADRAO.name,
      phone: registro.phone,
      email: registro.email,
      address: registro.address,
    };
  } catch {
    return { ...PADRAO };
  }
}
