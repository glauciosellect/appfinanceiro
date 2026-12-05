// Margem de lucro do orçamento a partir do custo informado em cada item.
// Itens sem custo ficam de fora do cálculo e são contados à parte (nunca assumimos custo zero).

export interface ItemMargem {
  quantidade: number
  subtotal: number // já com desconto do item
  custo_unitario?: number | null
}

export interface ResumoMargem {
  receita: number // soma dos itens com custo informado
  custo: number
  lucro: number
  margemPct: number | null // lucro / receita
  itensSemCusto: number
  itensComCusto: number
  prejuizo: boolean
  itensPrejuizo: number[] // índices dos itens vendidos abaixo do custo
}

const r2 = (n: number) => Math.round(n * 100) / 100

export function calcularMargem(itens: ItemMargem[], descontoGeralPct = 0): ResumoMargem {
  const fator = 1 - Math.min(Math.max(descontoGeralPct, 0), 100) / 100
  let receita = 0
  let custo = 0
  let comCusto = 0
  const itensPrejuizo: number[] = []
  itens.forEach((i, idx) => {
    if (i.custo_unitario == null) return
    comCusto++
    const rec = i.subtotal * fator
    const cus = i.custo_unitario * i.quantidade
    receita += rec
    custo += cus
    if (rec < cus) itensPrejuizo.push(idx)
  })
  const lucro = receita - custo
  return {
    receita: r2(receita),
    custo: r2(custo),
    lucro: r2(lucro),
    margemPct: receita > 0 ? r2((lucro / receita) * 100) : null,
    itensSemCusto: itens.length - comCusto,
    itensComCusto: comCusto,
    prejuizo: comCusto > 0 && lucro < 0,
    itensPrejuizo,
  }
}
