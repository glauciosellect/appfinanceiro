import { describe, expect, it } from 'vitest'
import { pixDoOrcamento, txidOrcamento } from '@/lib/orcamento/pix'

const cfg = { chave_pix: 'maria@exemplo.com', nome_recebedor: 'Maria Eletricista', cidade: 'Juiz de Fora' }

describe('Pix do orçamento', () => {
  it('gera o copia e cola com chave, valor e txid', () => {
    const p = pixDoOrcamento(cfg, 1234.5, 'ORC-0007')!
    expect(p.startsWith('000201')).toBe(true)
    expect(p).toContain('br.gov.bcb.pix')
    expect(p).toContain('maria@exemplo.com')
    expect(p).toContain('54071234.50')
    expect(p).toContain('ORC0007')
    expect(p).toMatch(/6304[0-9A-F]{4}$/)
  })
  it('sem configuração completa ou valor inválido não gera', () => {
    expect(pixDoOrcamento(null, 10, '1')).toBeNull()
    expect(pixDoOrcamento({ ...cfg, cidade: '' }, 10, '1')).toBeNull()
    expect(pixDoOrcamento(cfg, 0, '1')).toBeNull()
  })
  it('txid só com letras e números', () => {
    expect(txidOrcamento('2026/0001')).toBe('20260001')
    expect(txidOrcamento('---')).toBe('***')
  })
})
