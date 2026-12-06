// Webhook da Fiscal Contora (v1), conforme https://fiscal.contora.com.br/documentacao/webhooks
//
// Assinatura: X-Fiscal-Signature = hex(HMAC-SHA256(`${X-Fiscal-Timestamp}.${corpo cru}`, secret)).
// Durante a rotação de segredo (24h) o segredo novo vem em X-Fiscal-Signature-Next.
// Anti-replay: recomendado rejeitar timestamps a mais de 5 minutos de diferença.
// Resposta esperada: qualquer HTTP 2xx em até 10 s (4xx não é reenviado).
import { createHmac, timingSafeEqual } from 'crypto'

export const TOLERANCIA_TIMESTAMP_MS = 5 * 60 * 1000

export function assinarWebhook(timestamp: string, corpo: string, secret: string): string {
  return createHmac('sha256', secret).update(`${timestamp}.${corpo}`).digest('hex')
}

function iguais(a: string, b: string): boolean {
  const ba = Buffer.from(a)
  const bb = Buffer.from(b)
  return ba.length === bb.length && timingSafeEqual(ba, bb)
}

export interface EntradaAssinatura {
  corpo: string
  timestamp: string | null
  assinatura: string | null
  assinaturaNext?: string | null
  secret: string
  agora?: number
}

export type ResultadoAssinatura = 'ok' | 'ausente' | 'invalida' | 'timestamp_fora_da_janela'

export function verificarAssinatura(e: EntradaAssinatura): ResultadoAssinatura {
  if (!e.secret || !e.timestamp || (!e.assinatura && !e.assinaturaNext)) return 'ausente'
  const esperada = assinarWebhook(e.timestamp, e.corpo, e.secret)
  const confere = [e.assinatura, e.assinaturaNext].some((s) => !!s && iguais(s.toLowerCase(), esperada))
  if (!confere) return 'invalida'
  const t = Date.parse(e.timestamp)
  const agora = e.agora ?? Date.now()
  if (Number.isNaN(t) || Math.abs(agora - t) > TOLERANCIA_TIMESTAMP_MS) return 'timestamp_fora_da_janela'
  return 'ok'
}

export type StatusDocumento = 'emitida' | 'erro' | 'cancelada' | 'processando'

export interface EventoContora {
  evento: string
  documentId: string | null
  tipoDocumento: string | null
  ambiente: 'homologacao' | 'producao' | null
  /** null = evento que não muda o status local (ex.: pedido de cancelamento rejeitado). */
  status: StatusDocumento | null
  numero: number | null
  serie: string | null
  chaveAcesso: string | null
  erro: string | null
  dados: Record<string, unknown>
}

const STATUS_POR_EVENTO: Record<string, StatusDocumento | null> = {
  'document.authorized': 'emitida',
  'document.rejected': 'erro',
  'document.failed': 'erro',
  'document.cancelled': 'cancelada',
  'document.cancellation_rejected': null,
  'document.queued': 'processando',
  'document.processing_started': 'processando',
}

/** Lê o corpo do webhook no formato documentado (id, event, data.document_id, data.status...). */
export function interpretarEvento(corpo: Record<string, unknown>): EventoContora {
  const evento = String(corpo.event ?? '')
  const dados = ((corpo.data ?? corpo.document ?? {}) as Record<string, unknown>)
  const str = (v: unknown) => (v === undefined || v === null || v === '' ? null : String(v))
  const codigo = str(dados.last_error_code)
  const msg = str(dados.last_error_message)
  const ambiente = dados.environment === 'producao' || dados.environment === 'homologacao' ? dados.environment : null
  const numero = dados.number !== undefined && dados.number !== null && !Number.isNaN(Number(dados.number)) ? Number(dados.number) : null
  return {
    evento,
    documentId: str(dados.document_id ?? dados.id ?? corpo.document_id),
    tipoDocumento: str(dados.document_type),
    ambiente,
    status: evento in STATUS_POR_EVENTO ? STATUS_POR_EVENTO[evento] : null,
    numero,
    serie: str(dados.series),
    chaveAcesso: str(dados.access_key),
    erro: codigo || msg ? `[${codigo ?? '?'}] ${msg ?? ''}`.trim() : null,
    dados,
  }
}

/** Evita regressão de estado: nota já emitida/cancelada não volta para erro/processando por evento atrasado. */
export function podeAplicar(atual: string | null | undefined, novo: StatusDocumento | null): boolean {
  if (!novo) return false
  const final = ['emitida', 'autorizada', 'cancelada']
  if (atual && final.includes(atual) && novo !== 'cancelada') return false
  return true
}
