import { describe, it, expect } from 'vitest'
import { intervaloDoMes, paraCsv, celula, dataBr } from '@/lib/contabilidade/csv'

describe('csv do contador', () => {
  it('intervalo do mês, inclusive dezembro', () => {
    expect(intervaloDoMes('2026-12')).toEqual({ inicio: '2026-12-01', fim: '2027-01-01', proximo: '2027-01-01' })
    expect(intervaloDoMes('2026-02')?.fim).toBe('2026-03-01')
    expect(intervaloDoMes('2026-13')).toBeNull()
    expect(intervaloDoMes('x')).toBeNull()
  })
  it('número com vírgula, texto com ; entre aspas e fórmula neutralizada', () => {
    expect(celula(1234.5)).toBe('1234,50')
    expect(celula('a;b')).toBe('"a;b"')
    expect(celula('diz "oi"')).toBe('"diz ""oi"""')
    expect(celula('=SOMA(A1)')).toBe("'=SOMA(A1)")
    expect(celula(-10)).toBe('-10,00')
    expect(celula(null)).toBe('')
  })
  it('csv tem BOM e quebra de linha', () => {
    const c = paraCsv(['a', 'b'], [[1, 'x']])
    expect(c.startsWith('﻿')).toBe(true)
    expect(c).toContain('a;b\r\n1,00;x')
  })
  it('data brasileira', () => {
    expect(dataBr('2026-12-06T10:00:00Z')).toBe('06/12/2026')
    expect(dataBr(null)).toBe('')
  })
})
