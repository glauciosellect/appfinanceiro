import { describe, it, expect } from 'vitest'
import { montarEvento } from '@/lib/google/evento'

const base = { numero_sequencial: '024-2026', cliente_nome: 'Mario', servico_data: '2026-12-10' }

describe('montarEvento', () => {
  it('com hora: 1h de duração no fuso de São Paulo', () => {
    const e = montarEvento({ ...base, servico_hora: '14:30' })
    expect(e.start).toEqual({ dateTime: '2026-12-10T14:30:00', timeZone: 'America/Sao_Paulo' })
    expect(e.end.dateTime).toBe('2026-12-10T15:30:00')
  })
  it('hora perto da meia-noite passa para o dia seguinte', () => {
    expect(montarEvento({ ...base, servico_hora: '23:30' }).end.dateTime).toBe('2026-12-11T00:30:00')
  })
  it('sem hora: dia inteiro, fim exclusivo', () => {
    const e = montarEvento(base)
    expect(e.start).toEqual({ date: '2026-12-10' })
    expect(e.end).toEqual({ date: '2026-12-11' })
  })
  it('virada de mês no dia inteiro', () => {
    expect(montarEvento({ ...base, servico_data: '2026-12-31' }).end.date).toBe('2027-01-01')
  })
  it('concluído ganha o ✅ e a descrição lista local, contato e responsável', () => {
    const e = montarEvento({ ...base, concluido: true, servico_local: 'Rua A, 10', cliente_telefone: '32 99999-0000', responsavel_nome: 'João' })
    expect(e.summary.startsWith('✅')).toBe(true)
    expect(e.description).toContain('Local: Rua A, 10')
    expect(e.description).toContain('Responsável: João')
    expect(e.location).toBe('Rua A, 10')
  })
})
