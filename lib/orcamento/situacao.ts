// Situação de um orçamento para o dono e para o cliente. Funções puras (sem banco), com testes.

export interface DadosSituacao {
  status?: string
  data_pedido: string // AAAA-MM-DD
  validade_dias?: number | null
  aceito_em?: string | null
  recusado_em?: string | null
  visto_em?: string | null
}

export type CodigoSituacao = 'cancelado' | 'concluido' | 'aceito' | 'recusado' | 'vencido' | 'visto' | 'aberto'

// Data limite (AAAA-MM-DD) ou null quando o orçamento não tem validade.
export function dataLimite(p: Pick<DadosSituacao, 'data_pedido' | 'validade_dias'>): string | null {
  if (!p.validade_dias || p.validade_dias <= 0) return null
  const [a, m, d] = p.data_pedido.slice(0, 10).split('-').map(Number)
  const dt = new Date(Date.UTC(a, m - 1, d + p.validade_dias))
  return dt.toISOString().slice(0, 10)
}

export function hojeISO(agora = new Date()): string {
  const a = agora.getFullYear(), m = String(agora.getMonth() + 1).padStart(2, '0'), d = String(agora.getDate()).padStart(2, '0')
  return `${a}-${m}-${d}`
}

export function estaVencido(p: DadosSituacao, hoje = hojeISO()): boolean {
  const lim = dataLimite(p)
  return lim !== null && hoje > lim && !p.aceito_em
}

export function situacaoOrcamento(p: DadosSituacao, hoje = hojeISO()): CodigoSituacao {
  if (p.status === 'cancelado') return 'cancelado'
  if (p.status === 'concluido') return 'concluido'
  if (p.aceito_em) return 'aceito'
  if (p.recusado_em) return 'recusado'
  if (estaVencido(p, hoje)) return 'vencido'
  if (p.visto_em) return 'visto'
  return 'aberto'
}

export const ROTULO_SITUACAO: Record<CodigoSituacao, { texto: string; classe: string }> = {
  cancelado: { texto: 'Cancelado', classe: 'bg-gray-100 text-gray-600' },
  concluido: { texto: 'Concluído', classe: 'bg-green-100 text-green-700' },
  aceito: { texto: 'Aceito pelo cliente', classe: 'bg-emerald-100 text-emerald-700' },
  recusado: { texto: 'Recusado pelo cliente', classe: 'bg-red-100 text-red-700' },
  vencido: { texto: 'Vencido', classe: 'bg-gray-200 text-gray-700' },
  visto: { texto: 'Cliente já viu', classe: 'bg-sky-100 text-sky-700' },
  aberto: { texto: 'Em aberto', classe: 'bg-amber-100 text-amber-700' },
}
