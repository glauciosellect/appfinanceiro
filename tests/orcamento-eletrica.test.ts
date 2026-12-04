import { describe, expect, it } from 'vitest'
import { calcularEletrica, CUSTOS_ELETRICA_EXEMPLO, PADROES_ELETRICA } from '@/lib/orcamento/calculo/eletricista'

const base = {
  pontosLuz: 12, tomadasUso: 10, tomadasEspecificas: 2, interruptores: 8, distanciaQuadroM: 8, perdaPct: 10,
  parametros: PADROES_ELETRICA, custos: CUSTOS_ELETRICA_EXEMPLO, margemPct: 30, maoDeObra: { porPonto: 0, deslocamento: 0 },
}

describe('cálculo do eletricista (exemplo, a validar pelo Chefe)', () => {
  it('agrupa circuitos: 12 luzes = 2, 10 tomadas = 2, 2 TUE = 2', () => {
    expect(calcularEletrica(base).resumo.circuitos).toBe(6)
  })
  it('escolhe quadro com reserva', () => {
    const q = calcularEletrica(base).linhas.find((l) => l.chave === 'quadro')
    expect(q?.descricao).toContain('12')
  })
  it('sem preço avisa', () => {
    const r = calcularEletrica({ ...base, custos: {} })
    expect(r.resumo.linhasSemPreco).toBeGreaterThan(0)
  })
  it('mão de obra por ponto', () => {
    const r = calcularEletrica({ ...base, maoDeObra: { porPonto: 20, deslocamento: 50 } })
    expect(r.linhas.find((l) => l.descricao === 'Instalação por ponto')?.quantidade).toBe(32)
  })
  it('sem nada, sem linhas', () => {
    expect(calcularEletrica({ ...base, pontosLuz: 0, tomadasUso: 0, tomadasEspecificas: 0, interruptores: 0 }).linhas).toEqual([])
  })
})
