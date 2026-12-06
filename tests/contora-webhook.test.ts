import { describe, it, expect } from 'vitest'
import { createHmac } from 'crypto'
import { assinarWebhook, verificarAssinatura, interpretarEvento, podeAplicar } from '@/lib/fiscal/webhook-contora'

const corpo = JSON.stringify({
  id: 9931,
  event: 'document.authorized',
  data: { document_id: 'abc', document_type: 'nfe', status: 'authorized', environment: 'producao', series: 1, number: 5622, access_key: '3526', last_error_code: null },
})
const ts = '2026-10-21T08:55:25-03:00'
const agora = Date.parse(ts) + 1000

describe('assinatura do webhook da Contora', () => {
  it('aceita HMAC de timestamp.corpo', () => {
    const sig = assinarWebhook(ts, corpo, 'segredo')
    expect(verificarAssinatura({ corpo, timestamp: ts, assinatura: sig, secret: 'segredo', agora })).toBe('ok')
  })
  it('rejeita HMAC só do corpo (formato antigo do app)', () => {
    const antiga = createHmac('sha256', 'segredo').update(corpo).digest('hex')
    expect(verificarAssinatura({ corpo, timestamp: ts, assinatura: antiga, secret: 'segredo', agora })).toBe('invalida')
  })
  it('aceita o segredo novo em X-Fiscal-Signature-Next durante a rotação', () => {
    const next = assinarWebhook(ts, corpo, 'novo')
    expect(verificarAssinatura({ corpo, timestamp: ts, assinatura: 'x', assinaturaNext: next, secret: 'novo', agora })).toBe('ok')
  })
  it('rejeita timestamp fora de 5 minutos e cabeçalhos ausentes', () => {
    const sig = assinarWebhook(ts, corpo, 'segredo')
    expect(verificarAssinatura({ corpo, timestamp: ts, assinatura: sig, secret: 'segredo', agora: agora + 10 * 60 * 1000 })).toBe('timestamp_fora_da_janela')
    expect(verificarAssinatura({ corpo, timestamp: null, assinatura: sig, secret: 'segredo', agora })).toBe('ausente')
    expect(verificarAssinatura({ corpo, timestamp: ts, assinatura: sig, secret: '', agora })).toBe('ausente')
  })
})

describe('interpretação dos eventos', () => {
  it('autorizada vira emitida com número, série e chave', () => {
    const e = interpretarEvento(JSON.parse(corpo))
    expect(e).toMatchObject({ documentId: 'abc', tipoDocumento: 'nfe', status: 'emitida', numero: 5622, serie: '1', chaveAcesso: '3526', ambiente: 'producao', erro: null })
  })
  it('rejeitada traz o erro da SEFAZ', () => {
    const e = interpretarEvento({ event: 'document.rejected', data: { document_id: 'z', last_error_code: '732', last_error_message: 'Rejeição: CFOP' } })
    expect(e.status).toBe('erro')
    expect(e.erro).toBe('[732] Rejeição: CFOP')
  })
  it('cancelamento rejeitado não muda o status; evento desconhecido também não', () => {
    expect(interpretarEvento({ event: 'document.cancellation_rejected', data: { document_id: 'z' } }).status).toBeNull()
    expect(interpretarEvento({ event: 'company.certificate_expiring', data: {} }).status).toBeNull()
  })
})

describe('não regride o estado', () => {
  it('emitida não volta para erro, mas pode ser cancelada', () => {
    expect(podeAplicar('emitida', 'erro')).toBe(false)
    expect(podeAplicar('emitida', 'processando')).toBe(false)
    expect(podeAplicar('emitida', 'cancelada')).toBe(true)
    expect(podeAplicar('processando', 'emitida')).toBe(true)
    expect(podeAplicar('erro', 'emitida')).toBe(true)
    expect(podeAplicar('processando', null)).toBe(false)
  })
})
