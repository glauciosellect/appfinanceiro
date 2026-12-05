import { describe, it, expect } from 'vitest'
import { valorPorExtenso } from '@/lib/orcamento/extenso'

describe('valorPorExtenso', () => {
  it.each([
    [1, 'um real'],
    [2.5, 'dois reais e cinquenta centavos'],
    [0.01, 'um centavo'],
    [100, 'cem reais'],
    [101, 'cento e um reais'],
    [1000, 'mil reais'],
    [1250, 'mil, duzentos e cinquenta reais'],
    [2100.5, 'dois mil e cem reais e cinquenta centavos'],
    [1_000_000, 'um milhão de reais'],
    [0, 'zero real'],
  ])('%s', (v, esperado) => expect(valorPorExtenso(v)).toBe(esperado))
})
