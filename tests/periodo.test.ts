import { describe, expect, it } from 'vitest'
import { calcularPeriodo, diasDoIntervalo, periodoDaUrl, periodoParaUrl, somarDias, somarPorDia, variacaoPct } from '@/lib/dashboard/periodo'

describe('calcularPeriodo', () => {
  it('30 dias: atual de 30 dias terminando hoje e anterior de mesmo tamanho colado antes', () => {
    const p = calcularPeriodo({ tipo: 'preset', dias: 30 }, new Date('2026-11-29T12:00:00'))
    expect(p.atual).toEqual({ ini: '2026-10-31', fim: '2026-11-29' })
    expect(p.anterior).toEqual({ ini: '2026-10-01', fim: '2026-10-30' })
    expect(p.dias).toBe(30)
    expect(diasDoIntervalo(p.atual)).toHaveLength(30)
    expect(diasDoIntervalo(p.anterior)).toHaveLength(30)
  })
  it('personalizado com datas invertidas é normalizado', () => {
    const p = calcularPeriodo({ tipo: 'custom', ini: '2026-11-10', fim: '2026-11-01' })
    expect(p.atual).toEqual({ ini: '2026-11-01', fim: '2026-11-10' })
    expect(p.anterior).toEqual({ ini: '2026-10-22', fim: '2026-10-31' })
  })
})

describe('variacaoPct', () => {
  it('sem base anterior retorna null (nunca infinito)', () => expect(variacaoPct(10, 0)).toBeNull())
  it('calcula variação positiva e negativa', () => {
    expect(variacaoPct(150, 100)).toBe(50)
    expect(variacaoPct(50, 100)).toBe(-50)
  })
  it('base negativa usa o módulo', () => expect(variacaoPct(-50, -100)).toBe(50))
})

describe('somarPorDia', () => {
  it('soma por dia, dias sem lançamento ficam 0 e datas fora do intervalo são ignoradas', () => {
    const dias = ['2026-11-01', '2026-11-02', '2026-11-03']
    const s = somarPorDia([
      { data: '2026-11-01', valor: 10 }, { data: '2026-11-01T10:00', valor: 5 },
      { data: '2026-11-03', valor: 7 }, { data: '2026-12-01', valor: 99 }, { data: null, valor: 1 },
    ], dias)
    expect(s).toEqual([15, 0, 7])
  })
})

describe('período na URL', () => {
  it('lê presets válidos e personalizado', () => {
    expect(periodoDaUrl('?periodo=60')).toEqual({ tipo: 'preset', dias: 60 })
    expect(periodoDaUrl('?de=2026-11-01&ate=2026-11-10')).toEqual({ tipo: 'custom', ini: '2026-11-01', fim: '2026-11-10' })
  })
  it('ignora valores inválidos', () => {
    expect(periodoDaUrl('?periodo=15')).toBeNull()
    expect(periodoDaUrl('?de=abc&ate=2026-11-10')).toBeNull()
  })
  it('ida e volta', () => {
    expect(periodoDaUrl(periodoParaUrl({ tipo: 'preset', dias: 7 }))).toEqual({ tipo: 'preset', dias: 7 })
    expect(somarDias('2026-11-30', 1)).toBe('2026-12-01')
  })
})
