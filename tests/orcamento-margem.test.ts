import { describe, it, expect } from 'vitest'
import { calcularMargem } from '@/lib/orcamento/margem'

describe('calcularMargem', () => {
  it('calcula lucro e margem', () => {
    const r = calcularMargem([{ quantidade: 2, subtotal: 200, custo_unitario: 60 }])
    expect(r.lucro).toBe(80)
    expect(r.margemPct).toBe(40)
    expect(r.prejuizo).toBe(false)
  })
  it('avisa prejuízo', () => {
    const r = calcularMargem([{ quantidade: 1, subtotal: 50, custo_unitario: 80 }])
    expect(r.prejuizo).toBe(true)
    expect(r.itensPrejuizo).toEqual([0])
  })
  it('ignora itens sem custo, sem assumir zero', () => {
    const r = calcularMargem([
      { quantidade: 1, subtotal: 100, custo_unitario: 40 },
      { quantidade: 1, subtotal: 500 },
    ])
    expect(r.itensSemCusto).toBe(1)
    expect(r.receita).toBe(100)
  })
  it('aplica desconto geral', () => {
    const r = calcularMargem([{ quantidade: 1, subtotal: 100, custo_unitario: 95 }], 10)
    expect(r.prejuizo).toBe(true)
  })
  it('sem custos informados não calcula margem', () => {
    const r = calcularMargem([{ quantidade: 1, subtotal: 100 }])
    expect(r.margemPct).toBeNull()
    expect(r.prejuizo).toBe(false)
  })
})
