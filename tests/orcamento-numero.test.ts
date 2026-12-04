import { describe, expect, it } from 'vitest'
import { lerNumero, textoNumero } from '@/lib/orcamento/numero'

describe('lerNumero (valores digitados no celular)', () => {
  it('aceita vírgula e ponto', () => {
    expect(lerNumero('12,50')).toBe(12.5)
    expect(lerNumero('12.5')).toBe(12.5)
  })
  it('entende milhar com ponto e decimal com vírgula', () => {
    expect(lerNumero('1.250,00')).toBe(1250)
  })
  it('vazio ou texto vira zero', () => {
    expect(lerNumero('')).toBe(0)
    expect(lerNumero('abc')).toBe(0)
  })
  it('ignora R$ e espaços', () => {
    expect(lerNumero('R$ 99,90 ')).toBe(99.9)
  })
})

describe('textoNumero', () => {
  it('mostra com vírgula e sem zeros sobrando', () => {
    expect(textoNumero(12.5)).toBe('12,5')
    expect(textoNumero(3)).toBe('3')
  })
})
