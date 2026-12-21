import "dotenv/config";
import path from "node:path";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { hashSenha } from "../src/lib/password";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL ?? "file:./dev.db",
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = process.env.SEED_EMAIL;
  const senha = process.env.SEED_PASSWORD;
  if (!email || !senha) {
    throw new Error("Defina SEED_EMAIL e SEED_PASSWORD no .env antes do seed.");
  }

  const passwordHash = await hashSenha(senha);
  const user = await prisma.user.upsert({
    where: { email },
    update: { passwordHash },
    create: { name: "Responsável", email, passwordHash },
  });

  const servicos = [
    { name: "Troca de tela (notebook/smartphone)", description: "Diagnóstico + tela nova com garantia de 90 dias.", basePrice: 350 },
    { name: "Formatação e backup de dados", description: "Sistema reinstalado com backup completo dos seus arquivos.", basePrice: 180 },
    { name: "Limpeza interna e troca de pasta térmica", description: "Notebook volta a trabalhar frio e silencioso.", basePrice: 150 },
    { name: "Reparo de placa (nível componente)", description: "Orçamento feito após diagnóstico laboratorial.", basePrice: 400 },
    { name: "Troca de bateria", description: "Bateria nova com 6 meses de garantia.", basePrice: 160 },
  ];
  for (const s of servicos) {
    const existe = await prisma.serviceItem.findFirst({ where: { name: s.name } });
    if (!existe) {
      await prisma.serviceItem.create({
        data: { name: s.name, description: s.description, basePrice: s.basePrice },
      });
    }
  }

  console.log(`Usuário de acesso criado/atualizado: ${user.email}`);
}

main()
  .catch((e) => {
    console.error("Seed falhou:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());