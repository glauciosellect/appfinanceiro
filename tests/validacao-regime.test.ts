import { describe, it, expect } from 'vitest'
import { validarEmissaoNfe, podeEnviarIbsCbs } from '@/lib/fiscal/validacao-regime'

describe('validarEmissaoNfe', () => {
  it('aceita Simples com cadastro igual', () => {
    expect(validarEmissaoNfe({ regimePerfil: 'simples', regimeContora: 'simples', csosnItens: ['102', '500'] })).toBeNull()
  })
  it('aceita quando o cadastro da Contora ainda não foi gravado', () => {
    expect(validarEmissaoNfe({ regimePerfil: 'simples', regimeContora: null, csosnItens: ['102'] })).toBeNull()
  })
  it('bloqueia regime diferente (rejeição 180)', () => {
    const msg = validarEmissaoNfe({ regimePerfil: 'mei', regimeContora: 'simples', csosnItens: ['102'] })
    expect(msg).toContain('180')
    expect(msg).toContain('Ativar')
  })
  it('bloqueia regime indefinido', () => {
    expect(validarEmissaoNfe({ regimePerfil: undefined, regimeContora: 'simples', csosnItens: [] })).toContain('regime tributário')
  })
  it('MEI só aceita CSOSN 102, 300, 400 (item sem CSOSN vale 400)', () => {
    expect(validarEmissaoNfe({ regimePerfil: 'mei', regimeContora: 'mei', csosnItens: ['102', null, '300'] })).toBeNull()
    const msg = validarEmissaoNfe({ regimePerfil: 'mei', regimeContora: 'mei', csosnItens: ['101', '900'] })
    expect(msg).toContain('782')
    expect(msg).toContain('101')
  })
  it('Simples aceita CSOSN 101', () => {
    expect(validarEmissaoNfe({ regimePerfil: 'simples', regimeContora: 'simples', csosnItens: ['101'] })).toBeNull()
  })
})

describe('podeEnviarIbsCbs', () => {
  it('só no Simples', () => {
    expect(podeEnviarIbsCbs('simples')).toBe(true)
    expect(podeEnviarIbsCbs('mei')).toBe(false)
  })
})
