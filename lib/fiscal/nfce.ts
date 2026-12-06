// Regras da emissão da NFC-e (modelo 65) a partir de uma venda do PDV.
// Funções puras, sem rede nem banco, para poderem ser testadas.

const normaliza = (v?: string | null) =>
  String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

/** Código do meio de pagamento (tPag da NFC-e). O PDV guarda só o nome da forma
 * ("Dinheiro", "Pix", "Cartão de Crédito"...); o tipo, quando existe, tem prioridade. */
export function meioPagamentoNfce(tipo?: string | null, nome?: string | null): { method: string; indicator: 0 | 1 } {
  const t = normaliza(tipo)
  const n = normaliza(nome)
  const tem = (...ks: string[]) => ks.some((k) => t === k || n.includes(k.replace('_', ' ')))
  if (n.includes('fiado') || n.includes('crediario')) return { method: '05', indicator: 1 }
  if (tem('dinheiro')) return { method: '01', indicator: 0 }
  if (tem('cheque')) return { method: '02', indicator: 0 }
  if (tem('cartao_credito', 'credito')) return { method: '03', indicator: 0 }
  if (tem('cartao_debito', 'debito')) return { method: '04', indicator: 0 }
  if (tem('boleto')) return { method: '15', indicator: 1 }
  if (tem('pix')) return { method: '17', indicator: 0 }
  return { method: '99', indicator: 0 }
}

const arred = (n: number) => Math.round(n * 100) / 100

/** Divide o desconto geral da venda entre os itens, proporcional ao valor de cada um.
 * O último item absorve a diferença de arredondamento, então a soma fecha exata. */
export function ratearDescontoGeral(valoresItens: number[], descontoGeral: number): number[] {
  const total = valoresItens.reduce((s, v) => s + v, 0)
  const desconto = Math.min(Math.max(0, descontoGeral), total)
  if (desconto <= 0 || total <= 0) return valoresItens.map(() => 0)
  let acumulado = 0
  return valoresItens.map((v, i) => {
    if (i === valoresItens.length - 1) return arred(desconto - acumulado)
    const parte = arred((v / total) * desconto)
    acumulado = arred(acumulado + parte)
    return parte
  })
}

export interface ProdutoFiscalNfce {
  id: string
  descricao?: string | null
  ncm?: string | null
  cfop?: string | null
  icms_csosn?: string | null
}

/** Produtos que impedem a emissão: sem NCM de 8 dígitos ou sem CSOSN cadastrado.
 * Não usamos um padrão por conta própria: o cadastro fiscal tem de estar certo. */
export function produtosSemCadastroFiscal(produtos: ProdutoFiscalNfce[]): string[] {
  const nomes: string[] = []
  for (const p of produtos) {
    const ncm = String(p.ncm ?? '').replace(/\D/g, '')
    if (ncm.length !== 8 || !p.icms_csosn) nomes.push(p.descricao || p.id)
  }
  return nomes
}

export function mensagemProdutosSemCadastro(nomes: string[]): string {
  const lista = nomes.slice(0, 5).join(', ') + (nomes.length > 5 ? ` e mais ${nomes.length - 5}` : '')
  return `Complete o cadastro fiscal (NCM com 8 dígitos e CSOSN) em Produtos fiscais antes de emitir o cupom: ${lista}.`
}

/** A soma dos pagamentos tem de cobrir o total do cupom; o excedente vira troco (só se houver dinheiro). */
export function validarPagamentosNfce(total: number, pagamentos: Array<{ method: string; amount: number }>): string | null {
  if (!pagamentos.length) return 'A venda não tem pagamento registrado.'
  const soma = arred(pagamentos.reduce((s, p) => s + p.amount, 0))
  if (soma < arred(total)) return 'A soma dos pagamentos é menor que o total da venda.'
  if (soma > arred(total) && !pagamentos.some((p) => p.method === '01')) {
    return 'Pagamento maior que o total sem dinheiro: o troco só pode ser dado em dinheiro.'
  }
  return null
}
