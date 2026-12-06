import { describe, it, expect } from 'vitest'
import { unzipSync, strFromU8 } from 'fflate'
import { montarZip, nomeSeguro } from '@/lib/contabilidade/zip'

describe('zip do contador', () => {
  it('monta pastas e conteúdo', () => {
    const z = unzipSync(montarZip([
      { caminho: 'xml/nfe/1.xml', conteudo: '<a/>' },
      { caminho: 'LEIAME.txt', conteudo: 'oi' },
    ]))
    expect(Object.keys(z).sort()).toEqual(['LEIAME.txt', 'xml/nfe/1.xml'])
    expect(strFromU8(z['xml/nfe/1.xml'])).toBe('<a/>')
  })
  it('nome seguro', () => {
    expect(nomeSeguro('../etc/passwd')).toBe('_etc_passwd')
    expect(nomeSeguro('')).toBe('sem-nome')
  })
})
