import { describe, it, expect } from 'vitest'
import { meioPagamentoNfce, ratearDescontoGeral, produtosSemCadastroFiscal, validarPagamentosNfce } from '@/lib/fiscal/nfce'

describe('meioPagamentoNfce', () => {
  it('mapeia os tipos do PDV', () => {
    expect(meioPagamentoNfce('dinheiro').method).toBe('01')
    expect(meioPagamentoNfce('cartao_credito').method).toBe('03')
    expect(meioPagamentoNfce('cartao_debito').method).toBe('04')
    expect(meioPagamentoNfce('pix').method).toBe('17')
    expect(meioPagamentoNfce('boleto')).toEqual({ method: '15', indicator: 1 })
    expect(meioPagamentoNfce('outro', 'Fiado')).toEqual({ method: '05', indicator: 1 })
    expect(meioPagamentoNfce('ted').method).toBe('99')
    // o PDV guarda só o nome
    expect(meioPagamentoNfce(undefined, 'Dinheiro').method).toBe('01')
    expect(meioPagamentoNfce(undefined, 'Pix').method).toBe('17')
    expect(meioPagamentoNfce(undefined, 'Cartão de Crédito').method).toBe('03')
    expect(meioPagamentoNfce(undefined, 'Cartão de Débito').method).toBe('04')
    expect(meioPagamentoNfce(undefined, 'Fiado')).toEqual({ method: '05', indicator: 1 })
  })
})

describe('ratearDescontoGeral', () => {
  it('soma exata e proporcional', () => {
    const r = ratearDescontoGeral([10, 20, 30], 10)
    expect(r.reduce((s, v) => Math.round((s + v) * 100) / 100, 0)).toBe(10)
    expect(r[0]).toBeCloseTo(1.67, 2)
  })
  it('sem desconto', () => expect(ratearDescontoGeral([5, 5], 0)).toEqual([0, 0]))
  it('desconto maior que o total é limitado', () => {
    expect(ratearDescontoGeral([10], 50)).toEqual([10])
  })
})

describe('produtosSemCadastroFiscal', () => {
  it('bloqueia sem NCM de 8 dígitos ou sem CSOSN', () => {
    const r = produtosSemCadastroFiscal([
      { id: '1', descricao: 'A', ncm: '22030000', icms_csosn: '102' },
      { id: '2', descricao: 'B', ncm: '', icms_csosn: '102' },
      { id: '3', descricao: 'C', ncm: '22030000', icms_csosn: null },
    ])
    expect(r).toEqual(['B', 'C'])
  })
})

describe('validarPagamentosNfce', () => {
  it('aceita pagamento exato e troco em dinheiro', () => {
    expect(validarPagamentosNfce(10, [{ method: '17', amount: 10 }])).toBeNull()
    expect(validarPagamentosNfce(10, [{ method: '01', amount: 20 }])).toBeNull()
  })
  it('recusa pagamento menor, vazio ou troco sem dinheiro', () => {
    expect(validarPagamentosNfce(10, [{ method: '17', amount: 9 }])).toContain('menor')
    expect(validarPagamentosNfce(10, [])).toContain('não tem pagamento')
    expect(validarPagamentosNfce(10, [{ method: '17', amount: 12 }])).toContain('troco')
  })
})
