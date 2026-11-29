# Dashboard Padrão NuClick (regras extraídas do SyncroMoney)

> Extraído do print do dashboard modelo (SyncroFlow) e aplicado ao SyncroMoney.
> O arquivo `NUCLICK_DASHBOARD_MASTER.md` não foi localizado; quando existir, comparar com este documento.

## Layout (de cima para baixo)
1. **Título "Dashboard"** + subtítulo `Resultados · <período atual> · comparado a <período anterior>`.
2. Linha de ações: `Atualizado às HH:MM` · **Atualizar** · **Exportar resumo (CSV)**.
3. **Filtro de período** (canto direito): 7 / 30 / 60 / 90 dias e **Personalizado** (de/até). Padrão: 30 dias. O período anterior tem sempre o mesmo tamanho e termina na véspera do atual.
4. **AGORA** — 4 cards de status em tempo real (não dependem do filtro). Card que exige ação fica âmbar com a explicação ("requer atenção").
5. **RESUMO DO PERÍODO** — 6 cards: valor, variação % vs período anterior (seta + cor), subtexto e minigráfico diário. Sem base anterior mostra "sem base anterior" (nunca "+∞%").
6. **ANÁLISE** — gráfico de movimento por dia (área) com chips de totais, **Ver como tabela** e **CSV**; gráfico de rosca com legenda e % ao lado.

## Regras
- Só dado real do banco; dia sem registro = 0. Nada estimado.
- Variação: `(atual − anterior) / |anterior|`; anterior = 0 → "sem base anterior". Cards de custo/despesa usam `inverso` (subir é ruim, fica vermelho).
- Cor de destaque do SyncroMoney: **verde (emerald)**; vermelho = saída/atraso; âmbar = atenção; azul/roxo = contagens.
- Claro e escuro; mobile em 1 coluna (AGORA) e cards empilhados.
- CSV no padrão brasileiro: `;`, vírgula decimal, BOM UTF-8.

## Componentes (`components/dashboard/padrao.tsx`, `lib/dashboard/periodo.ts`)
`DashTitulo`, `Secao`, `CardAgora`, `CardResumo`, `GraficoMovimento`, `Rosca`; helpers `calcularPeriodo`, `somarPorDia`, `variacaoPct`, `baixarCsvTabela`.

## Métricas por versão do SyncroMoney
| Bloco | PRO / PREMIUM (`/dashboard`) | Intro (`/intro`) |
|---|---|---|
| AGORA | A receber em aberto · A pagar em aberto · Em atraso · Saldo em contas | Caixa (aberto/fechado) · Vendas hoje · Contas vencidas · Atenção no estoque |
| RESUMO | Recebido · Pago · Resultado · Nº recebimentos · Nº pagamentos · Ticket médio recebido | Vendas · Nº de vendas · Ticket médio · Entradas recebidas · Saídas pagas · Resultado |
| ANÁLISE | Entradas × saídas por dia · Despesas por categoria | Vendas, entradas e saídas por dia · Vendas por forma de pagamento |
| Fonte | `parcelas_receber`, `parcelas_pagar`, `contas_correntes`, `transactions` | RPCs existentes `intro_dashboard` e `intro_relatorio` |

Nenhuma migração de banco foi necessária.

## Barra superior
Tema claro/escuro (sol/lua) · sino de notificações · avatar com inicial + nome em maiúsculas. O sino aceita `notificacoes` mas o app ainda não tem fonte de notificações: mostra "Nenhuma notificação".
