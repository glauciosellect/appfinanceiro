import { describe, expect, it } from 'vitest'
import { dataLimite, estaVencido, situacaoOrcamento } from '@/lib/orcamento/situacao'

const base = { data_pedido: '2026-12-01' }

describe('situação do orçamento', () => {
  it('calcula a data limite, inclusive virando o mês', () => {
    expect(dataLimite({ ...base, validade_dias: 15 })).toBe('2026-12-16')
    expect(dataLimite({ data_pedido: '2026-12-20', validade_dias: 15 })).toBe('2027-01-04')
    expect(dataLimite({ ...base, validade_dias: null })).toBeNull()
  })
  it('vence só depois do último dia', () => {
    const p = { ...base, validade_dias: 15 }
    expect(estaVencido(p, '2026-12-16')).toBe(false)
    expect(estaVencido(p, '2026-12-17')).toBe(true)
  })
  it('orçamento sem validade nunca vence', () => {
    expect(estaVencido(base, '2030-01-01')).toBe(false)
  })
  it('aceito não vence e recusa vence a validade', () => {
    expect(situacaoOrcamento({ ...base, validade_dias: 7, aceito_em: '2026-12-05T10:00:00Z' }, '2026-12-30')).toBe('aceito')
    expect(situacaoOrcamento({ ...base, validade_dias: 7, recusado_em: '2026-12-05T10:00:00Z' }, '2026-12-30')).toBe('recusado')
  })
  it('ordem: concluído/cancelado, aceito, recusado, vencido, visto, aberto', () => {
    expect(situacaoOrcamento({ ...base, status: 'cancelado', aceito_em: 'x' })).toBe('cancelado')
    expect(situacaoOrcamento({ ...base, validade_dias: 7, visto_em: 'x' }, '2026-12-30')).toBe('vencido')
    expect(situacaoOrcamento({ ...base, visto_em: 'x' }, '2026-12-02')).toBe('visto')
    expect(situacaoOrcamento(base, '2026-12-02')).toBe('aberto')
  })
})
