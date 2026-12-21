import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { conferirSenha } from "../src/lib/password";

async function main() {
  const adapter = new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? "file:./dev.db",
  });
  const prisma = new PrismaClient({ adapter });

  const user = await prisma.user.findFirst();
  const ok =
    user && (await conferirSenha(process.env.SEED_PASSWORD ?? "", user.passwordHash));
  const hashOk = user?.passwordHash.startsWith("$2") ?? false;
  console.log(
    JSON.stringify({ usuario: user?.email, senhaConfere: !!ok, hashBcrypt: hashOk })
  );
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});