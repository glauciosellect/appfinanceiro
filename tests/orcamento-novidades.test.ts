import { describe, expect, it } from 'vitest'
import { novidadesPedidos } from '@/lib/orcamento/novidades'
import type { Pedido } from '@/types'

const agora = Date.parse('2026-12-05T12:00:00Z')
const p = (o: Partial<Pedido>) => ({ id: 'x', numero_sequencial: '1', status: 'pendente', clientes: { id: 'c', nome: 'Ana' }, ...o }) as Pedido

describe('novidades dos clientes', () => {
  it('lista aceite, recusa com motivo e abertura recentes, mais novos primeiro', () => {
    const r = novidadesPedidos([
      p({ id: 'a', aceito_em: '2026-12-05T10:00:00Z' }),
      p({ id: 'b', recusado_em: '2026-12-05T11:00:00Z', recusa_motivo: 'caro' }),
      p({ id: 'c', visto_em: '2026-12-04T11:00:00Z' }),
    ], agora)
    expect(r.map((n) => n.id)).toEqual(['b', 'a', 'c'])
    expect(r[0].texto).toContain('“caro”')
  })
  it('ignora antigos, cancelados e abertura de quem já aceitou', () => {
    const r = novidadesPedidos([
      p({ id: 'a', aceito_em: '2026-11-20T10:00:00Z' }),
      p({ id: 'b', status: 'cancelado', aceito_em: '2026-12-05T10:00:00Z' }),
      p({ id: 'c', visto_em: '2026-12-05T10:00:00Z', aceito_em: '2026-12-05T10:30:00Z' }),
    ], agora)
    expect(r.map((n) => n.id)).toEqual(['c'])
    expect(r[0].texto).toContain('aceitou')
  })
})
