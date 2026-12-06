import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/parceiro/auth'
import { baixarEstoqueNfe } from '@/lib/estoque/movimentos'
import { interpretarEvento, podeAplicar, verificarAssinatura } from '@/lib/fiscal/webhook-contora'

// Webhook da Fiscal Contora (v1) — um único endpoint recebe os eventos de
// NF-e e NFS-e de todas as empresas da conta. Formato real (documentação
// oficial, 21/10/2026): cabeçalhos X-Fiscal-Timestamp e X-Fiscal-Signature
// (HMAC-SHA256 de "timestamp.corpo"), corpo { id, event, data: { document_id,
// document_type, status, number, series, access_key, last_error_* ... } }.
// Responde 2xx em até 10 s; 4xx não é reenviado pela Contora.
// A rota é pública no proxy.ts (a Contora não tem sessão): a proteção é a assinatura.
export async function POST(req: NextRequest) {
  try {
    return await tratar(req)
  } catch (err) {
    // Exceção inesperada: 200 com log. 5xx repetido (15 seguidos) suspende o endpoint na Contora.
    console.error('[contora-webhook] exceção inesperada (respondendo 200):', err)
    return NextResponse.json({ ok: false, error: 'interno' })
  }
}

async function tratar(req: NextRequest) {
  const rawBody = await req.text()
  const secret = process.env.CONTORA_WEBHOOK_SECRET ?? ''

  const verificacao = verificarAssinatura({
    corpo: rawBody,
    timestamp: req.headers.get('x-fiscal-timestamp'),
    assinatura: req.headers.get('x-fiscal-signature'),
    assinaturaNext: req.headers.get('x-fiscal-signature-next'),
    secret,
  })
  if (verificacao !== 'ok') {
    console.error('[contora-webhook] rejeitado:', verificacao, secret ? '' : '(CONTORA_WEBHOOK_SECRET não configurado)')
    return NextResponse.json({ ok: false, error: verificacao }, { status: 401 })
  }

  let corpo: Record<string, unknown>
  try {
    corpo = JSON.parse(rawBody) as Record<string, unknown>
  } catch {
    return NextResponse.json({ ok: false, error: 'json inválido' }, { status: 400 })
  }

  const ev = interpretarEvento(corpo)
  console.log('[contora-webhook] evento:', ev.evento, 'tipo:', ev.tipoDocumento, 'document_id:', ev.documentId, 'status:', ev.status)

  // Eventos que não são de documento (certificado, NF-e recebida...) ou que
  // não mudam o status: confirma o recebimento e segue.
  if (!ev.documentId || !ev.status) return NextResponse.json({ ok: true, ignorado: true })

  const supabase = getSupabaseAdmin()
  const agora = new Date().toISOString()

  // 1) NF-e / NFC-e (tabela nfe_emitidas)
  if (ev.tipoDocumento !== 'nfse') {
    const { data: nfe } = await supabase
      .from('nfe_emitidas')
      .select('id, user_id, status, numero, serie, itens')
      .eq('contora_document_id', ev.documentId)
      .maybeSingle()

    if (nfe) {
      if (!podeAplicar(nfe.status as string, ev.status)) return NextResponse.json({ ok: true, ignorado: true })
      const { error } = await supabase
        .from('nfe_emitidas')
        .update({
          status: ev.status,
          chave_acesso: ev.chaveAcesso ?? undefined,
          numero: ev.numero ?? undefined,
          serie: ev.serie ?? undefined,
          erro_mensagem: ev.status === 'erro' ? ev.erro : null,
          updated_at: agora,
        })
        .eq('id', nfe.id)
      if (error) {
        console.error('[contora-webhook] erro ao atualizar NF-e:', error)
        return NextResponse.json({ ok: false, error: 'db' }, { status: 500 }) // 5xx: a Contora reenvia
      }
      // Autorizada agora: baixa o estoque uma única vez (a função é idempotente).
      if (ev.status === 'emitida' && nfe.status !== 'emitida') {
        const itens = (nfe.itens as Array<{ codigo_produto?: string; quantidade_comercial?: number }> | null) ?? []
        await baixarEstoqueNfe(supabase, nfe.user_id as string, `NF-e ${ev.serie ?? nfe.serie}/${ev.numero ?? nfe.numero} (saída)`, itens.map((it) => ({
          codigo: it.codigo_produto,
          quantidade: Number(it.quantidade_comercial ?? 0),
        })))
      }
      return NextResponse.json({ ok: true })
    }
  }

  // 1b) NFC-e do PDV (colunas nfce_* da venda)
  if (ev.tipoDocumento !== 'nfse') {
    const { data: venda } = await supabase.from('vendas').select('id, nfce_status').eq('nfce_document_id', ev.documentId).maybeSingle()
    if (venda) {
      const mapa: Record<string, string> = { emitida: 'autorizada', erro: 'rejeitada', cancelada: 'cancelada', processando: 'processando' }
      const novo = mapa[ev.status as string]
      // não volta atrás: autorizada/cancelada só avançam
      if (!novo || venda.nfce_status === 'cancelada' || (venda.nfce_status === 'autorizada' && novo === 'processando')) {
        return NextResponse.json({ ok: true, ignorado: true })
      }
      const { error } = await supabase.from('vendas').update({
        nfce_status: novo,
        nfce_chave: ev.chaveAcesso ?? undefined,
        nfce_erro: novo === 'rejeitada' ? ev.erro : null,
        nfce_emitida_em: novo === 'autorizada' ? agora : undefined,
      }).eq('id', venda.id)
      if (error) {
        console.error('[contora-webhook] erro ao atualizar NFC-e:', error)
        return NextResponse.json({ ok: false, error: 'db' }, { status: 500 })
      }
      return NextResponse.json({ ok: true })
    }
  }

  // 2) NFS-e (tabela nfse) — vocabulário próprio: 'autorizada'
  const statusNfse = ev.status === 'emitida' ? 'autorizada' : ev.status
  const { data: atual } = await supabase.from('nfse').select('id, status').eq('contora_document_id', ev.documentId).maybeSingle()
  if (!atual) {
    console.warn('[contora-webhook] documento não encontrado no app:', ev.documentId)
    return NextResponse.json({ ok: true, ignorado: true })
  }
  if (!podeAplicar(atual.status as string, statusNfse === 'autorizada' ? 'emitida' : (statusNfse as 'erro' | 'cancelada' | 'processando'))) {
    return NextResponse.json({ ok: true, ignorado: true })
  }

  const { error: dbError } = await supabase
    .from('nfse')
    .update({
      status: statusNfse,
      numero: ev.numero !== null ? String(ev.numero) : undefined,
      erro_mensagem: ev.status === 'erro' ? ev.erro : null,
      retorno_provedor: ev.dados,
      updated_at: agora,
    })
    .eq('id', atual.id)
  if (dbError) {
    console.error('[contora-webhook] erro ao atualizar NFS-e:', dbError)
    return NextResponse.json({ ok: false, error: 'db' }, { status: 500 })
  }

  // Nota de parceiro externo (ex.: GestorBIM): repassa o resultado ao webhook_url dele.
  // Leitura separada e tolerante: o banco do SyncroMoney pode não ter as colunas
  // de parceiro (migração 20260907_create_parceiros_api); sem elas não há parceiro
  // a avisar e o webhook segue normalmente.
  try {
    const { data: p, error: pErr } = await supabase
      .from('nfse')
      .select('parceiro_empresa_id, referencia_externa, tomador_razao_social, valor_servicos')
      .eq('id', atual.id)
      .maybeSingle()
    if (!pErr && p?.parceiro_empresa_id) {
      await encaminharWebhookParceiro(p.parceiro_empresa_id as string, {
        referenciaExterna: p.referencia_externa,
        notaId: atual.id,
        status: statusNfse,
        numeroNota: ev.numero,
        linkPdf: null,
        linkXml: null,
        tomadorNome: p.tomador_razao_social,
        valor: p.valor_servicos,
        mensagemErro: ev.erro,
      })
    }
  } catch (err) {
    console.error('[contora-webhook] falha ao avisar parceiro (ignorada):', err)
  }

  return NextResponse.json({ ok: true })
}

async function encaminharWebhookParceiro(parceiroEmpresaId: string, payload: Record<string, unknown>) {
  const supabase = getSupabaseAdmin()
  const { data: empresa } = await supabase.from('parceiro_empresas').select('webhook_url').eq('id', parceiroEmpresaId).single()
  if (!empresa?.webhook_url) return
  try {
    await fetch(empresa.webhook_url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evento: 'nfse.atualizada', ...payload }),
      signal: AbortSignal.timeout(5000),
    })
  } catch (err) {
    // Não derruba o webhook da Contora por falha do lado do parceiro; ele pode consultar GET /api/parceiro/v1/nfse/:id.
    console.error('[contora-webhook] falha ao encaminhar para parceiro:', err)
  }
}
