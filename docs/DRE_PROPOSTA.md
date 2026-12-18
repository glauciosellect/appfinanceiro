# Proposta: DRE verdadeiro (competência) para os produtos NuSystem

Status: **etapa 1 aplicada em 02/12/2026 (competência + plano de contas, migração 20261202). Etapas 2 a 4 seguem como proposta.** O que existe hoje é o "DRE gerencial por regime de caixa" no dashboard do SyncroMoney (Intro, PRO e PREMIUM), sem mudança de banco.

## Por que o DRE gerencial de hoje não é um DRE contábil
- Usa data de pagamento/recebimento (caixa). Um DRE usa a data em que a receita foi ganha e o custo ocorreu (competência).
- Categorias soltas, sem plano de contas. O mapeamento categoria → bloco fica só no navegador do usuário.
- Sem impostos sobre vendas ligados à venda, sem depreciação, sem provisões, sem receita financeira.
- PRO/PREMIUM não têm custo da mercadoria vendida (só pagamentos classificados como custo). O Intro tem, pelo custo do lote vendido.

## Mudanças de banco necessárias (todas aditivas; exigem aprovação antes de aplicar)
1. **Competência**: `data_competencia DATE` (padrão = data de emissão/venda) em `contas_pagar`, `contas_receber` e `transactions`; para parcelas, a competência é herdada da conta. Índice por `(user_id, data_competencia)`.
2. **Plano de contas**: tabela `plano_contas (id, user_id, codigo, nome, grupo_dre, natureza, ativo)` com `grupo_dre` em: `receita_bruta`, `deducao`, `custo`, `despesa_operacional`, `receita_financeira`, `despesa_financeira`, `imposto_lucro`, `fora_resultado`. Coluna `plano_conta_id` em `categorias`, `contas_pagar`, `contas_receber`. Migração inicial: converter o mapeamento do navegador e as sugestões por nome em linhas do plano.
3. **Impostos e deduções**: `deducoes_venda (id, user_id, venda_ou_nota_id, tipo, valor, competencia)` alimentada pelos tributos já presentes nas NF-e/NFS-e emitidas, ou lançada à mão no Intro. Imposto sobre o lucro (IRPJ/CSLL) em conta própria.
4. **Custo da mercadoria**: no PRO/PREMIUM, guardar o custo unitário na venda/baixa de estoque (como o Intro já faz em `venda_item_lotes`) para ter CMV por competência.
5. **Bens e depreciação**: `bens (id, user_id, descricao, valor, data_aquisicao, vida_util_meses)` e lançamento mensal de depreciação calculado (não digitado).
6. **Provisões e ajustes** (férias, 13º, perdas): `lancamentos_ajuste` com competência e conta, para quem precisar.
7. Todas as tabelas com RLS por `user_id`, igual ao restante do app; funções `SECURITY INVOKER`.

## Estrutura do relatório (igual em todos os produtos)
Receita bruta → (−) deduções → receita líquida → (−) custos (CMV/CPV/serviços) → lucro bruto → (−) despesas operacionais → resultado operacional → (+/−) resultado financeiro → (−) imposto sobre o lucro → resultado líquido. Cada linha abre por conta do plano. Comparação com o período anterior e % da receita, como já está.

## Como servir os outros produtos
- Cálculo em `lib/dashboard/dre.ts` (puro, testado) e apresentação em `components/dashboard/dre.tsx`: cada produto só entrega as linhas (`LinhaDre[]`) a partir dos seus dados; a tela, o CSV, o aviso e os estados são os mesmos.
- Cada produto define só o mapeamento de seus dados para os grupos do plano de contas; o modelo de grupos é comum.

## Ordem sugerida
1) Competência + plano de contas (destrava o DRE correto para PRO/PREMIUM). 2) Deduções ligadas às notas. 3) CMV por venda no PRO/PREMIUM. 4) Bens/depreciação e provisões. Cada etapa entra com o DRE gerencial continuando a funcionar, e o rótulo "gerencial" só sai quando competência e plano de contas estiverem completos.
