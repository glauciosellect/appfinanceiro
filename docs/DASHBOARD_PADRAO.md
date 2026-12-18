# Dashboard Padrão NuSystem — aplicação no SyncroMoney

Base: [`NUCLICK_DASHBOARD_MASTER.md`](./NUCLICK_DASHBOARD_MASTER.md) (cópia para os próximos produtos) + o dashboard modelo (print do SyncroFlow).

## Regra de variação por produto
Os tokens semânticos do MASTER (`--background`, `--surface*`, `--text-*`, `--border`, `--accent`, `--success`, `--warning`, `--danger`, `--info`) ficam **iguais em todos os produtos**.
Só `--primary` e `--secondary` mudam por produto. No SyncroMoney são **verdes** (`--nc-primary` `#0A8F63`/`#34D399`, `--nc-secondary` `#0F766E`/`#2DD4BF`). Os tokens estão em `app/globals.css` com prefixo `--nc-`. Para outro produto, copie o bloco e troque só esses dois.

## Layout
Título + subtítulo (período e comparação) · Atualizado às / Atualizar / Exportar resumo (CSV) · filtro 7/30/60/90 dias e Personalizado (gravado na URL: `?periodo=30` ou `?de=…&ate=…`) · **AGORA** (4 cards em tempo real) · **RESUMO DO PERÍODO** (6 cards com variação vs período anterior, texto "antes: …", definição no ícone ⓘ e minigráfico) · **ANÁLISE** (movimento por dia com legenda clicável, tabela alternativa e CSV; rosca com legenda clicável).

## Regras de integridade
- Só dado real. Dia sem lançamento = sem movimentação, mostrado como R$ 0,00 (avisado no subtítulo do gráfico). Sem base anterior → "sem base anterior", nunca "+∞%".
- Período anterior sempre com o mesmo tamanho do atual.
- Sentido do indicador: cards de saída/despesa/vencido usam `inverso` (aumento = vermelho/desfavorável). O sentido também sai em texto (leitor de tela e tooltip), não só por cor.
- Estados: carregando (skeleton), sem dados (gráfico e rosca), erro com "Tentar novamente", acesso negado com link para login.
- Gráficos: Recharts (a biblioteca que o app já usa). Animação desligada com `prefers-reduced-motion`.
- Acessibilidade: foco visível, `aria-pressed` nos filtros/legendas, alvos de toque de 44 px no mobile, resumo textual e tabela equivalente do gráfico.

## Métricas por versão (nenhuma migração de banco)
| Bloco | PRO / PREMIUM (`/dashboard`) | Intro (`/intro`) |
|---|---|---|
| AGORA | A receber em aberto · A pagar em aberto · Em atraso · Saldo em contas | Caixa · Vendas hoje · Contas vencidas · Atenção no estoque |
| RESUMO | Recebido · Pago · Resultado · Nº recebimentos · Nº pagamentos · Ticket médio recebido | Vendas · Nº de vendas · Ticket médio · Entradas recebidas · Saídas pagas · Resultado |
| ANÁLISE | Entradas × saídas por dia · Despesas por categoria | Vendas, entradas e saídas por dia · Vendas por forma de pagamento |
| Fonte | `parcelas_receber`, `parcelas_pagar`, `contas_correntes`, `transactions` | RPCs existentes `intro_dashboard` e `intro_relatorio` |

## Barra superior
Tema claro/escuro (sol/lua, persiste e respeita `prefers-color-scheme`) · sino de notificações · avatar com inicial + nome. O app ainda **não tem sistema de notificações**: o sino aceita `notificacoes` e hoje mostra "Nenhuma notificação". O nome vem de `full_name`/`name` do cadastro; sem isso, usa a primeira parte do e-mail.

## Recursos interativos (valem em Intro, PRO e PREMIUM)
- **Zoom:** seletor de intervalo abaixo do gráfico de movimento (arrastar as alças); botão "Zoom … · limpar".
- **Drill-down:** clicar em um dia do gráfico, ou na lupa de uma categoria / forma de pagamento, filtra a tabela de detalhamento; o filtro aparece como chip e pode ser limpo. Trocar o período limpa os filtros.
- **Tabela de detalhamento:** busca (sem acento), ordenação por coluna (`aria-sort`), paginação de 10 linhas e CSV do recorte. Roda no navegador sobre as linhas já carregadas do período (lógica em `lib/dashboard/tabela.ts`, testada). Paginação no servidor só será necessária se o volume por período passar de alguns milhares de linhas; hoje não há rota que pagine.
- **Glassmorphism moderado:** classe `.nc-vidro` (cards) com `@supports` e fallback opaco; desligado com `prefers-reduced-transparency`.
- **Inter:** classe `.nc-fonte`, só no dashboard e na barra superior (carregada sob demanda); o restante do app segue em Geist.
- **Limite conhecido:** as telas de contas a pagar/receber não aceitam filtro pela URL, então os atalhos "Abrir …" levam à lista sem filtro; o recorte fica na tabela do dashboard.

## Como rodar
`npm run test` (Vitest, `tests/periodo.test.ts` e `tests/tabela.test.ts`) · `npm run build` · `npx eslint <arquivos>`.
