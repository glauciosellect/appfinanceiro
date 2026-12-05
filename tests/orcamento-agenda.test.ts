import { describe, it, expect } from 'vitest'
import { grupoServico } from '@/lib/orcamento/agenda'

describe('grupoServico', () => {
  const hoje = '2026-12-05'
  it('classifica por data', () => {
    expect(grupoServico({ servico_data: '2026-12-04' }, hoje)).toBe('atrasado')
    expect(grupoServico({ servico_data: '2026-12-05' }, hoje)).toBe('hoje')
    expect(grupoServico({ servico_data: '2026-12-06' }, hoje)).toBe('proximo')
  })
  it('concluído vence a data', () => {
    expect(grupoServico({ servico_data: '2026-12-01', servico_concluido_em: '2026-12-02T10:00:00Z' }, hoje)).toBe('concluido')
  })
})
