import { describe, it, expect } from 'vitest'
import { sugerirGrupo, agruparSaidas, montarDrePro, montarDreIntro, pctDe } from '@/lib/dashboard/dre'

const v = (l: { id: string; valor: number }[], id: string) => l.find((x) => x.id === id)!.valor

describe('sugerirGrupo', () => {
  it('reconhece palavras comuns sem acento', () => {
    expect(sugerirGrupo('Impostos (DAS)')).toBe('deducoes')
    expect(sugerirGrupo('Fornecedores / mercadoria')).toBe('custos')
    expect(sugerirGrupo('Juros e tarifas bancárias')).toBe('financeiro')
    expect(sugerirGrupo('Compra de equipamento')).toBe('fora')
    expect(sugerirGrupo('Aluguel')).toBe('despesas')
    expect(sugerirGrupo('Outros')).toBe('despesas')
  })
})

describe('agruparSaidas', () => {
  it('soma por categoria e respeita o mapeamento do usuário', () => {
    const g = agruparSaidas([{ categoria: 'Aluguel', valor: 100 }, { categoria: 'Aluguel', valor: 50 }, { categoria: 'Frete', valor: 30 }], { Frete: 'custos' })
    expect(g.despesas.total).toBe(150)
    expect(g.custos.total).toBe(30)
    expect(g.despesas.itens).toEqual([{ nome: 'Aluguel', valor: 150 }])
  })
})

describe('montarDrePro', () => {
  const a = { receita: 1000, saidas: [{ categoria: 'Impostos', valor: 100 }, { categoria: 'Mercadoria', valor: 300 }, { categoria: 'Aluguel', valor: 200 }, { categoria: 'Juros', valor: 20 }, { categoria: 'Equipamento', valor: 500 }] }
  const l = montarDrePro(a, { receita: 0, saidas: [] }, {})
  it('encadeia os subtotais corretamente', () => {
    expect(v(l, 'liquida')).toBe(900)
    expect(v(l, 'bruto')).toBe(600)
    expect(v(l, 'operacional')).toBe(400)
    expect(v(l, 'resultado')).toBe(380)
  })
  it('investimento fica fora do resultado', () => {
    expect(v(l, 'fora')).toBe(500)
  })
  it('depreciação é marcada como não apurada', () => {
    expect(l.find((x) => x.id === 'deprec')!.naoApurado).toBe(true)
  })
  it('mapeamento do usuário muda o resultado', () => {
    const l2 = montarDrePro(a, { receita: 0, saidas: [] }, { Equipamento: 'despesas' })
    expect(v(l2, 'resultado')).toBe(-120)
  })
})

describe('montarDrePro por competência', () => {
  it('usa os mesmos blocos e troca os rótulos de regime', () => {
    const l = montarDrePro({ receita: 1000, saidas: [{ categoria: 'Aluguel', valor: 200 }] }, { receita: 0, saidas: [] }, {}, 'competencia')
    expect(v(l, 'resultado')).toBe(800)
    expect(l.find((x) => x.id === 'receita')!.rotulo).toContain('competência')
  })
})

describe('montarDreIntro', () => {
  const e = { vendas: 1000, outrasReceitas: 50, cmv: 400, despesas: 150, comprasMercadoria: 700 }
  const l = montarDreIntro(e, { vendas: 0, outrasReceitas: 0, cmv: 0, despesas: 0, comprasMercadoria: 0 })
  it('lucro bruto = receita − CMV; resultado = lucro bruto − despesas', () => {
    expect(v(l, 'receita')).toBe(1050)
    expect(v(l, 'bruto')).toBe(650)
    expect(v(l, 'resultado')).toBe(500)
  })
  it('compras de mercadoria não entram no resultado', () => {
    expect(v(l, 'compras')).toBe(700)
  })
})

describe('pctDe', () => {
  it('não inventa percentual com base zero', () => {
    expect(pctDe(10, 0)).toBeNull()
    expect(pctDe(25, 100)).toBe(25)
  })
})

describe('sugerirGrupo: palavra solta "das"', () => {
  it('não confunde "das" de preposição com o imposto DAS', () => {
    expect(sugerirGrupo('Contas das filiais')).toBe('despesas')
    expect(sugerirGrupo('DAS')).toBe('deducoes')
    expect(sugerirGrupo('Impostos (DAS)')).toBe('deducoes')
  })
})

describe('classificação corrigida e CMV real', () => {
  it('manutenção de equipamento e taxa de máquina de cartão não ficam fora do resultado', () => {
    expect(sugerirGrupo('Manutenção de equipamentos')).toBe('despesas')
    expect(sugerirGrupo('Aluguel de máquina de cartão')).toBe('financeiro')
    expect(sugerirGrupo('Compra de equipamento')).toBe('fora')
    expect(sugerirGrupo('Aquisição de máquina')).toBe('fora')
    expect(sugerirGrupo('Retirada de sócio')).toBe('fora')
    expect(sugerirGrupo('Pró-labore')).toBe('despesas')
  })
  it('com CMV real o custo vem do CMV e o pago vira informação fora do resultado', () => {
    const a = { receita: 1000, saidas: [{ categoria: 'Mercadoria', valor: 600 }, { categoria: 'Aluguel', valor: 100 }] }
    const p = { receita: 0, saidas: [] }
    const pago = montarDrePro(a, p, {}, 'caixa')
    const real = montarDrePro(a, p, {}, 'caixa', { a: 300, p: 0, usar: true })
    expect(pago.find((l) => l.id === 'resultado')!.valor).toBe(300)
    expect(real.find((l) => l.id === 'resultado')!.valor).toBe(600)
    expect(real.find((l) => l.id === 'custos')!.valor).toBe(300)
    expect(real.find((l) => l.id === 'compras')!.valor).toBe(600)
    expect(montarDrePro(a, p, {}, 'caixa', { a: 300, p: 0, usar: false }).find((l) => l.id === 'resultado')!.valor).toBe(300)
  })
})
