import { describe, it, expect } from 'vitest'
import { filtrarLinhas, ordenarLinhas, paginar, totalPaginas } from '@/lib/dashboard/tabela'

const L = [
  { d: 'Aluguel da loja', v: 1200, data: '2026-11-05' },
  { d: 'Venda balcão', v: 80.5, data: '2026-11-02' },
  { d: 'Água e luz', v: null, data: '2026-11-09' },
  { d: 'Cafeteria Açaí', v: 15, data: '2026-11-01' },
]

describe('filtrarLinhas', () => {
  it('ignora acento e maiúsculas', () => {
    expect(filtrarLinhas(L, 'acai', ['d'])).toHaveLength(1)
    expect(filtrarLinhas(L, 'AGUA', ['d'])).toHaveLength(1)
  })
  it('exige todos os termos', () => {
    expect(filtrarLinhas(L, 'venda balcao', ['d'])).toHaveLength(1)
    expect(filtrarLinhas(L, 'venda aluguel', ['d'])).toHaveLength(0)
  })
  it('busca vazia devolve tudo', () => {
    expect(filtrarLinhas(L, '  ', ['d'])).toBe(L)
  })
})

describe('ordenarLinhas', () => {
  it('números em ordem numérica, não alfabética', () => {
    expect(ordenarLinhas(L, 'v', 'asc').map((l) => l.v)).toEqual([15, 80.5, 1200, null])
  })
  it('vazios ficam no fim nos dois sentidos', () => {
    expect(ordenarLinhas(L, 'v', 'desc').map((l) => l.v)).toEqual([1200, 80.5, 15, null])
  })
  it('texto em pt-BR e sem alterar a lista original', () => {
    const r = ordenarLinhas(L, 'd', 'asc').map((l) => l.d)
    expect(r[0]).toBe('Água e luz')
    expect(L[0].d).toBe('Aluguel da loja')
  })
})

describe('paginar', () => {
  const nums = Array.from({ length: 23 }, (_, i) => i + 1)
  it('divide em páginas e informa o intervalo', () => {
    expect(totalPaginas(23, 10)).toBe(3)
    const p = paginar(nums, 3, 10)
    expect(p.itens).toEqual([21, 22, 23])
    expect([p.de, p.ate]).toEqual([21, 23])
  })
  it('corrige página fora do intervalo e lista vazia', () => {
    expect(paginar(nums, 99, 10).pagina).toBe(3)
    expect(paginar(nums, 0, 10).pagina).toBe(1)
    const v = paginar([], 1, 10)
    expect([v.paginas, v.de, v.ate]).toEqual([1, 0, 0])
  })
})
