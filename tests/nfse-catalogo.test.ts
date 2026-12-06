import { describe, it, expect } from 'vitest'
import { CATALOGO_NFSE, SERVICOS_EMISSAO, idServico, resolverServico, complementoValido } from '@/lib/fiscal/nfse-catalogo'

const jf = '3136702'
const get = (c: string) => CATALOGO_NFSE.find((s) => s.codigo === c)!

describe('catálogo NFS-e', () => {
  it('códigos nacionais têm 6 dígitos', () => {
    for (const s of SERVICOS_EMISSAO) expect(s.codigoNacional).toMatch(/^\d{6}$/)
  })
  it('itens "revisar" ficam fora da lista de emissão', () => {
    expect(SERVICOS_EMISSAO.some((s) => s.situacao === 'revisar')).toBe(false)
    expect(SERVICOS_EMISSAO.length).toBeLessThan(CATALOGO_NFSE.length)
  })
  it('14.02 e 14.06 confirmados em Juiz de Fora', () => {
    expect(resolverServico(get('14.02'), jf)).toEqual({ complemento: '002', aviso: null })
    expect(resolverServico(get('14.06'), jf)).toEqual({ complemento: '006', aviso: null })
  })
  it('fora de Juiz de Fora não envia o complemento e avisa', () => {
    const r = resolverServico(get('14.02'), '3550308')
    expect(r.complemento).toBe('')
    expect(r.aviso).toContain('prefeitura')
  })
  it('ids da lista são únicos (14.01 tem variantes por complemento)', () => {
    const ids = SERVICOS_EMISSAO.map(idServico)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('Juiz de Fora: suporte de informática 008 e variantes de 14.01', () => {
    expect(resolverServico(get('1.07'), jf).complemento).toBe('008')
    const v = (id: string) => SERVICOS_EMISSAO.find((s) => idServico(s) === id)!
    expect(resolverServico(v('14.01-inf'), jf).complemento).toBe('009')
    expect(resolverServico(v('14.01-clim'), jf).complemento).toBe('008')
    expect(resolverServico(v('14.01-ele'), jf).complemento).toBe('005')
  })
  it('serviço sem complemento confirmado avisa para confirmar com a prefeitura', () => {
    const r = resolverServico(get('17.01'), jf)
    expect(r.complemento).toBe('')
    expect(r.aviso).toContain('E0312')
  })
})

describe('complementoValido', () => {
  it('vazio ou 3 dígitos', () => {
    expect(complementoValido('')).toBe(true)
    expect(complementoValido('008')).toBe(true)
    expect(complementoValido('8')).toBe(false)
    expect(complementoValido('0080')).toBe(false)
  })
})

describe('ofícios (sem CNAE/NBS)', () => {
  const v = (id: string) => SERVICOS_EMISSAO.find((s) => idServico(s) === id)!
  it('têm complemento confirmado em Juiz de Fora; só avisam do CNAE se a empresa não tem cadastrado', () => {
    const r = resolverServico(v('7.02-049'), jf, true)
    expect(r.complemento).toBe('049')
    expect(r.aviso).toBeNull()
    expect(resolverServico(v('7.02-049'), jf, false).aviso).toContain('Configurações > Fiscal')
    expect(resolverServico(v('14.13-002'), jf).complemento).toBe('002')
    expect(resolverServico(v('11.02-002'), jf).complemento).toBe('002')
  })
  it('fora de Juiz de Fora não envia o complemento e avisa da prefeitura', () => {
    const r = resolverServico(v('7.02-049'), '3550308')
    expect(r.complemento).toBe('')
    expect(r.aviso).toContain('prefeitura')
  })
  it('nenhum ofício traz CNAE ou NBS inventados', () => {
    for (const id of ['7.02-038', '7.02-041', '7.02-044', '7.02-045', '7.02-047', '7.02-049', '7.02-051', '7.05-003', '7.06-004', '11.02-002', '14.13-002']) {
      expect(v(id).cnae).toBe('')
      expect(v(id).nbs).toBe('')
    }
  })
})
