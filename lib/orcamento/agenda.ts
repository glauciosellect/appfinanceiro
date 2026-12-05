// Agrupa serviços agendados por situação para a tela de agenda.
export interface ServicoAgenda {
  servico_data?: string | null
  servico_concluido_em?: string | null
}

export type GrupoAgenda = 'atrasado' | 'hoje' | 'proximo' | 'concluido'

export function grupoServico(s: ServicoAgenda, hojeISO: string): GrupoAgenda {
  if (s.servico_concluido_em) return 'concluido'
  const d = (s.servico_data ?? '').slice(0, 10)
  if (d < hojeISO) return 'atrasado'
  if (d === hojeISO) return 'hoje'
  return 'proximo'
}

export const ROTULO_GRUPO: Record<GrupoAgenda, string> = {
  atrasado: 'Atrasados',
  hoje: 'Hoje',
  proximo: 'Próximos',
  concluido: 'Concluídos',
}
