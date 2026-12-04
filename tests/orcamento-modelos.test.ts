import { describe, expect, it } from 'vitest'
import { MODELOS_OFICIO } from '@/lib/orcamento/modelos'

describe('modelos por ofício', () => {
  it('cada ofício tem id único e linhas com serviço e material', () => {
    const ids = MODELOS_OFICIO.map((o) => o.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const o of MODELOS_OFICIO) {
      expect(o.linhas.some((l) => l.tipo === 'servico')).toBe(true)
      expect(o.linhas.some((l) => l.tipo === 'material')).toBe(true)
    }
  })
  it('não há linhas repetidas dentro de um ofício', () => {
    for (const o of MODELOS_OFICIO) {
      const nomes = o.linhas.map((l) => l.nome)
      expect(new Set(nomes).size).toBe(nomes.length)
    }
  })
})
