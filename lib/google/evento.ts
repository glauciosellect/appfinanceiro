// Monta o evento do Google Agenda a partir de um serviço agendado (função pura, testável).
import type { EventoGoogle } from '@/lib/google/agenda'

export interface ServicoParaEvento {
  numero_sequencial: string
  titulo?: string | null
  cliente_nome?: string | null
  cliente_telefone?: string | null
  servico_data: string            // AAAA-MM-DD
  servico_hora?: string | null    // HH:MM
  servico_local?: string | null
  servico_obs?: string | null
  responsavel_nome?: string | null
  concluido?: boolean
  link?: string
}

const TZ = 'America/Sao_Paulo'
const DURACAO_PADRAO_MIN = 60

function somarMinutos(data: string, hora: string, minutos: number): { data: string; hora: string } {
  const [h, m] = hora.split(':').map(Number)
  const total = h * 60 + m + minutos
  const dias = Math.floor(total / 1440)
  const resto = ((total % 1440) + 1440) % 1440
  const d = new Date(data + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + dias)
  const hh = String(Math.floor(resto / 60)).padStart(2, '0')
  const mm = String(resto % 60).padStart(2, '0')
  return { data: d.toISOString().slice(0, 10), hora: `${hh}:${mm}` }
}

export function montarEvento(s: ServicoParaEvento): EventoGoogle {
  const nome = s.cliente_nome || 'Cliente'
  const summary = `${s.concluido ? '✅ ' : ''}Serviço: ${nome}${s.titulo ? ` — ${s.titulo}` : ''} (${s.numero_sequencial})`
  const linhas = [
    s.servico_local && `Local: ${s.servico_local}`,
    s.cliente_telefone && `Contato: ${s.cliente_telefone}`,
    s.responsavel_nome && `Responsável: ${s.responsavel_nome}`,
    s.servico_obs && `Obs.: ${s.servico_obs}`,
    s.link && `Orçamento: ${s.link}`,
  ].filter(Boolean) as string[]

  const base = { summary, description: linhas.join('\n'), location: s.servico_local || undefined }
  const hora = (s.servico_hora ?? '').match(/^\d{2}:\d{2}/)?.[0]
  if (!hora) {
    // Sem hora: evento de dia inteiro (o fim é exclusivo no Google).
    const fim = somarMinutos(s.servico_data, '00:00', 1440).data
    return { ...base, start: { date: s.servico_data }, end: { date: fim } }
  }
  const fim = somarMinutos(s.servico_data, hora, DURACAO_PADRAO_MIN)
  return {
    ...base,
    start: { dateTime: `${s.servico_data}T${hora}:00`, timeZone: TZ },
    end: { dateTime: `${fim.data}T${fim.hora}:00`, timeZone: TZ },
  }
}
