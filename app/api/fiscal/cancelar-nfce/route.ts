import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { cancelarNFe, consultarNFe } from '@/lib/fiscal/contora'

// Cancela o cupom fiscal (NFC-e) autorizado de uma venda do PDV Premium.
// O prazo de cancelamento é definido pela SEFAZ do estado; se passou, a Contora/SEFAZ devolve o erro e mostramos aqui.
// Cancelar o cupom NÃO cancela a venda: depois disso o botão "Cancelar" da venda fica liberado.
export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const { venda_id, motivo } = await req.json().catch(() => ({})) as { venda_id?: string; motivo?: string }
  const justificativa = String(motivo ?? '').trim()
  if (!venda_id) return NextResponse.json({ error: 'Informe a venda.' }, { status: 400 })
  if (justificativa.length < 15) return NextResponse.json({ error: 'A justificativa do cancelamento precisa ter pelo menos 15 caracteres.' }, { status: 400 })

  const [{ data: venda }, { data: cfg }] = await Promise.all([
    supabase.from('vendas').select('id, nfce_status, nfce_document_id, nfce_ambiente').eq('id', venda_id).eq('user_id', user.id).single(),
    supabase.from('fiscal_config').select('contora_company_id, ambiente').eq('user_id', user.id).single(),
  ])
  if (!venda) return NextResponse.json({ error: 'Venda não encontrada.' }, { status: 404 })
  if (venda.nfce_status !== 'autorizada' || !venda.nfce_document_id) {
    return NextResponse.json({ error: 'Só é possível cancelar um cupom já autorizado.' }, { status: 400 })
  }
  if (!cfg?.contora_company_id) return NextResponse.json({ error: 'Empresa não cadastrada na Contora.' }, { status: 400 })
  const ambiente = (venda.nfce_ambiente ?? cfg.ambiente ?? 'homologacao') as 'homologacao' | 'producao'

  let r = await cancelarNFe(cfg.contora_company_id, venda.nfce_document_id, justificativa, ambiente)
  if (r.erros?.length) {
    return NextResponse.json({ ok: false, error: r.erros.map((e) => e.mensagem).join('; ') }, { status: 422 })
  }
  // O cancelamento também é assíncrono: acompanha por alguns segundos.
  for (let i = 0; i < 4 && r.status !== 'cancelled'; i++) {
    await new Promise((res) => setTimeout(res, 2000))
    r = await consultarNFe(cfg.contora_company_id, venda.nfce_document_id, ambiente)
    if (r.erros?.length) break
  }
  if (r.status === 'cancelled') {
    await supabase.from('vendas').update({ nfce_status: 'cancelada', nfce_erro: null }).eq('id', venda.id).eq('user_id', user.id)
    return NextResponse.json({ ok: true, status: 'cancelada' })
  }
  return NextResponse.json({
    ok: false,
    status: 'autorizada',
    error: r.erros?.map((e) => e.mensagem).join('; ') ?? 'O cancelamento foi enviado e ainda não foi confirmado. Consulte de novo em instantes.',
  }, { status: 202 })
}
