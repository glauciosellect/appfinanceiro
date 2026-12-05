import { describe, it, expect } from 'vitest'
import { calcularOficio } from '@/lib/orcamento/calculo/oficios'

const base = { base: 40, demaos: 2, perdaPct: 10, margemPct: 0, maoDeObraPorBase: 0, deslocamento: 0 }

describe('calcularOficio', () => {
  it('pintura: tinta por demão com perda', () => {
    const r = calcularOficio({ ...base, oficio: 'pintor' })
    const tinta = r.linhas.find((l) => l.descricao === 'Tinta')!
    expect(tinta.quantidade).toBe(8.8) // 40 * 0.1 * 2 * 1.1
  })
  it('itens contados arredondam para cima', () => {
    const r = calcularOficio({ ...base, oficio: 'pedreiro', base: 10, perdaPct: 5 })
    expect(r.linhas.find((l) => l.descricao.startsWith('Blocos'))!.quantidade).toBe(263) // 262,5
  })
  it('sem custo: preço nulo e aviso; nunca inventa valor', () => {
    const r = calcularOficio({ ...base, oficio: 'gesseiro' })
    expect(r.linhas.every((l) => l.precoUnit === null)).toBe(true)
    expect(r.semValor).toBeGreaterThan(0)
    expect(r.totalVenda).toBe(0)
  })
  it('custo, margem e mão de obra entram no total', () => {
    const r = calcularOficio({ ...base, oficio: 'gesseiro', base: 10, perdaPct: 0, margemPct: 50, custos: { placa: 10 }, maoDeObraPorBase: 20 })
    expect(r.linhas.find((l) => l.descricao.startsWith('Placa'))!.precoUnit).toBe(15)
    expect(r.totalVenda).toBe(10 * 15 + 10 * 20)
  })
  it('rendimento editado vale', () => {
    const r = calcularOficio({ ...base, oficio: 'pintor', perdaPct: 0, demaos: 1, rendimentos: { tinta: 0.2 } })
    expect(r.linhas.find((l) => l.descricao === 'Tinta')!.quantidade).toBe(8)
  })
  it('sem medida não calcula', () => {
    expect(calcularOficio({ ...base, oficio: 'pintor', base: 0 }).linhas).toHaveLength(0)
  })
})
