import { describe, it, expect } from 'vitest'
import { tributacaoItem, csosnValido, origemValida } from '@/lib/fiscal/tributacao-produto'

describe('tributação por produto (Simples/MEI)', () => {
  it('sem cadastro fiscal mantém o padrão anterior: origem 0 e CSOSN 400', () => {
    expect(tributacaoItem('1')).toMatchObject({ icms_origem: '0', icms_situacao_tributaria: '400', pis_situacao_tributaria: '07' })
    expect(tributacaoItem('1', { icms_origem: null, icms_csosn: null }).icms_situacao_tributaria).toBe('400')
  })
  it('usa origem e CSOSN do produto', () => {
    expect(tributacaoItem('1', { icms_origem: 1, icms_csosn: '102' })).toMatchObject({ icms_origem: '1', icms_situacao_tributaria: '102' })
  })
  it('ignora valores inválidos', () => {
    expect(tributacaoItem('1', { icms_origem: 9, icms_csosn: '00' })).toMatchObject({ icms_origem: '0', icms_situacao_tributaria: '400' })
    expect(csosnValido('102')).toBe(true)
    expect(csosnValido('00')).toBe(false)
    expect(origemValida(8)).toBe(true)
    expect(origemValida('1')).toBe(false)
  })
  it('regime normal não muda', () => {
    expect(tributacaoItem('3')).toMatchObject({ icms_situacao_tributaria: '00', icms_aliquota: 12, pis_aliquota_porcentual: 1.65 })
  })
})
