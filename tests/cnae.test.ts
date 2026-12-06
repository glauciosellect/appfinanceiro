import { describe, it, expect } from 'vitest'
import { normalizarCnaes, cnaeParaEmissao } from '@/lib/fiscal/cnae'

describe('cnae da empresa', () => {
  it('normaliza, tira repetidos e inválidos e garante um principal', () => {
    const l = normalizarCnaes([
      { codigo: '6209-1/00', descricao: 'TI' },
      { codigo: '6209100', descricao: 'repetido' },
      { codigo: '123', descricao: 'curto' },
      { codigo: '4321500', descricao: 'Elétrica', principal: true },
    ])
    expect(l.map((c) => c.codigo)).toEqual(['6209100', '4321500'])
    expect(l.filter((c) => c.principal).map((c) => c.codigo)).toEqual(['4321500'])
  })
  it('lixo vira lista vazia', () => {
    expect(normalizarCnaes(null)).toEqual([])
    expect(cnaeParaEmissao([], '6209100')).toBe('')
  })
  it('usa o escolhido se for da empresa, senão o principal', () => {
    const l = normalizarCnaes([{ codigo: '6209100', principal: true }, { codigo: '4321500' }])
    expect(cnaeParaEmissao(l, '4321500')).toBe('4321500')
    expect(cnaeParaEmissao(l, '9999999')).toBe('6209100')
    expect(cnaeParaEmissao(l)).toBe('6209100')
  })
})
