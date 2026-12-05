import { describe, expect, it } from 'vitest'
import { calcularArCondicionado, faixaDoBtu } from '@/lib/orcamento/calculo/ar-condicionado'

const base = { sobraM: 1, perdaPct: 10, incluirDisjuntor: true, incluirSuporte: true, custos: {}, margemPct: 0, maoDeObra: { porEquipamento: 0, deslocamento: 0 } }

describe('ar-condicionado (exemplo)', () => {
  it('escolhe a faixa pelo BTU', () => {
    expect(faixaDoBtu(9000)?.ate).toBe(12000)
    expect(faixaDoBtu(12000)?.ate).toBe(12000)
    expect(faixaDoBtu(12001)?.ate).toBe(18000)
    expect(faixaDoBtu(90000)).toBeNull()
  })
  it('um split de 12000 BTU a 5 m: 6,5 -> 7 m de tubo (5*1,1+1)', () => {
    const r = calcularArCondicionado({ ...base, equipamentos: [{ btu: 12000, distanciaM: 5 }] })
    const liq = r.linhas.find((l) => l.chave === 'tubo_liquido')
    expect(liq?.quantidade).toBe(7)
    expect(r.linhas.find((l) => l.chave === 'suporte')?.quantidade).toBe(1)
    expect(r.linhas.find((l) => l.chave === 'disjuntor')?.descricao).toContain('10 A')
  })
  it('dois splits iguais somam as linhas', () => {
    const r = calcularArCondicionado({ ...base, equipamentos: [{ btu: 12000, distanciaM: 5 }, { btu: 9000, distanciaM: 5 }] })
    expect(r.linhas.find((l) => l.chave === 'tubo_liquido')?.quantidade).toBe(14)
    expect(r.linhas.find((l) => l.chave === 'suporte')?.quantidade).toBe(2)
  })
  it('sem custo informado a linha fica sem preço e avisa', () => {
    const r = calcularArCondicionado({ ...base, equipamentos: [{ btu: 12000, distanciaM: 5 }] })
    expect(r.linhas.every((l) => l.precoUnit === null)).toBe(true)
    expect(r.avisos.some((a) => a.includes('sem valor'))).toBe(true)
  })
  it('aplica margem só no material e soma mão de obra', () => {
    const r = calcularArCondicionado({ ...base, margemPct: 50, custos: { suporte: 100 }, equipamentos: [{ btu: 12000, distanciaM: 5 }], maoDeObra: { porEquipamento: 300, deslocamento: 50 } })
    expect(r.linhas.find((l) => l.chave === 'suporte')?.precoUnit).toBe(150)
    expect(r.resumo.totalVenda).toBe(150 + 300 + 50)
  })
  it('avisa distância longa e BTU fora das faixas', () => {
    const r = calcularArCondicionado({ ...base, equipamentos: [{ btu: 12000, distanciaM: 20 }, { btu: 90000, distanciaM: 5 }] })
    expect(r.avisos.some((a) => a.includes('15 m'))).toBe(true)
    expect(r.avisos.some((a) => a.includes('fora das faixas'))).toBe(true)
  })
})
