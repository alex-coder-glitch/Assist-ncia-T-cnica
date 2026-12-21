# TechAssist — Sistema para Assistência Técnica

Sistema local (não-SaaS) com site público e painel de gestão de ordens de serviço.

## Stack

- Next.js 16 (App Router, Cache Components) + TypeScript
- Prisma 7 + SQLite (arquivo `prisma/dev.db`)
- Tailwind CSS 4
- bcryptjs (senhas com hash)

## Como rodar

```bash
npm install
npx prisma migrate dev   # cria o banco
npx prisma db seed       # cria usuário e catálogo (lê .env)
npm run dev               # http://localhost:3000
```

O usuário inicial é definido por `SEED_EMAIL` e `SEED_PASSWORD` no arquivo `.env`
(que está no `.gitignore`). Entre em `http://localhost:3000/acesso` com essas credenciais.

## Estrutura

| Caminho | O que é |
| --- | --- |
| `/` | Site público (hero, marquee de marcas, scrollytelling, serviços, contato) |
| `/servicos` | Catálogo público com preços de partida |
| `/orcamento` | Formulário público de pedido + dúvidas (accordion) |
| `/acesso` | Login (senha com hash bcrypt, sessão em tabela no banco) |
| `/gestao/*` | Painel: ordens de serviço, clientes, catálogo |

## Segurança

- **Nunca** há o termo "admin" em links ou paths; a área restrita é `/gestao`.
- Toda página de `/gestao` e toda Server Action revalida a sessão **no servidor**,
  conferindo o token no banco (`src/lib/session.ts`).
- Senhas sempre com hash bcrypt (custo 12).
- Todo texto enviado pelo usuário passa por `src/lib/sanitize.ts` antes de gravar/exibir.
- Erros são genéricos para o usuário; o erro completo vai para `logs/app.log`
  via `src/lib/logger.ts`.

## Scripts de apoio

- `npx prisma db seed` — cria/atualiza usuário e catálogo inicial
- `npx tsx --env-file=.env prisma/testar-auth.ts` — confere hash e senha do seed
- `npx tsx --env-file=.env prisma/criar-sessao-teste.ts` — imprime um token de sessão válido por 1h (teste)

## Efeitos e componentes (pedido do cliente)

Cursor spotlight, botão magnético, hover com aumento, scroll reveal, máscara de
texto, marquee de marcas, parallax no fundo, glassmorphism, foto viva no topo,
scrollytelling com pin, view transitions, smooth scroll com inércia, nav sticky,
hambúrguer (mobile/tablet), toast no canto direito em cima, breadcrumb, skeleton
em páginas/listas/tabelas, accordion e dropdown, menu kebab.