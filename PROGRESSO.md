# PROGRESSO
Tarefa: Sistema de Assistência Técnica (TechAssist) — apenas sistema de gestão, sem site público
Stack: Next.js (App Router) + Prisma + SQLite + Tailwind

[x] 1. Base: projeto Next criado e abrindo (http://localhost:3000)
[x] 2. Banco + login: Prisma/SQLite, senha com hash, sessão validada no servidor, rota /gestao protegida, logs de erro
[x] 3. Site público: layout, sticky nav, hambúrguer, cursor spotlight, botão magnético, marquee, glassmorphism, parallax
[x] 4. Site público: seções com formatos diferentes (hero com foto viva, scrollytelling com pin, serviços assimétricos, máscara de texto)
[x] 5. Site público: /servicos com breadcrumb e skeleton; /orcamento com formulário + accordion de dúvidas
[x] 6. Gestão: OS (listagem com skeleton, tabela, kebab menu, toast, breadcrumb, dropdown de status, detalhes/edição)
[x] 7. Gestão: clientes e catálogo de serviços/preços
[x] 8. Build de produção + conferência final no navegador e README
[x] 9. Tema claro que segue prefers-color-scheme (sem forçar): tokens + classes semânticas, telas trocadas de cor fixa para tokens
[x] 10. Tema azul: cor primária âmbar → azul (escuro #38bdf8, claro #2563eb), sem forçar preferência do usuário
[x] 11. Remover site público: / (site), componentes de marketing, proxy só para /gestao e /acesso
[x] 12. Banco: equipamentos (marca/modelo/série/garantia), peças/estoque, diagnóstico e pagamento na OS
[x] 13. Dashboard /gestao com KPIs (abertas, em reparo, prontas, entregues, receita, atrasadas)
[x] 14. Módulos: equipamentos e peças/estoque com CRUD
[x] 15. OS completa: diagnóstico, causa, solução, garantia e pagamento; busca/filtro por status
[x] 16. Build de produção + conferência final no navegador
[x] 17. Peças na OS: adicionar/remover com baixa de estoque e subtotal
[x] 18. Relatório PDF: página de impressão da OS (diagnóstico, garantia, peças)
[x] 19. Financeiro completo: lançamentos, saldo, a receber e relatórios por período
[x] 20. Tema claro/escuro manual: botão com persistência e sem flash
[x] 21. Build de produção + conferência final no navegador
[x] 22. Configurações: aba /gestao/configuracoes com nome, telefone, e-mail e endereço da assistência (singleton no banco, exibido no cabeçalho, acesso e impressão)
[x] 23. Código da OS só numérico (OS-0001, sem ano) + data de entrada e saída (saída ao finalizar)
[x] 24. Botão "Ver ordem de serviço" após criar a OS, com código clicável na listagem

Regras do cliente: sem "admin" no link, validação de sessão no servidor, hash de senha, sanitizar entradas, erros genéricos pro usuário + log completo no servidor, sem gradiente roxo, sem emoji em título, cada seção com formato diferente, títulos com número + prazo.
