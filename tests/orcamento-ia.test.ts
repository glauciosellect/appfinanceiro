import { describe, expect, it } from 'vitest'
import { custoUsd, extrairItens } from '@/lib/orcamento/ia/ler-projeto'

describe('leitura de projeto (parte sem IA)', () => {
  it('extrai itens do JSON, mesmo com texto em volta', () => {
    const r = extrairItens('ok {"itens":[{"descricao":"Tomada","quantidade":12,"unidade":"un"},{"descricao":"x","quantidade":0}],"observacoes":"p2 ilegível"} fim')
    expect(r?.itens).toHaveLength(1)
    expect(r?.observacoes).toBe('p2 ilegível')
  })
  it('devolve null se não for JSON', () => { expect(extrairItens('sem json')).toBeNull() })
  it('custo usa preços por milhão de tokens', () => { expect(custoUsd(1_000_000, 0)).toBe(3) })
})
