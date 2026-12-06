import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { emitirNFe, consultarNFe, isTokenConfigured, type ItemNFe } from '@/lib/fiscal/contora'
import { tributacaoItem } from '@/lib/fiscal/tributacao-produto'
import { validarEmissaoNfe } from '@/lib/fiscal/validacao-regime'
import {
  meioPagamentoNfce, ratearDescontoGeral, produtosSemCadastroFiscal,
  mensagemProdutosSemCadastro, validarPagamentosNfce,
} from '@/lib/fiscal/nfce'

// Emite (ou reenvia) o cupom fiscal de uma venda concluída do PDV Premium.
// Se a emissão falhar, a venda continua salva e fica com nfce_status = 'pendente' e o erro em
// nfce_erro, para reenviar depois. O CSC não passa por aqui: fica na empresa, na Contora.
const arred = (n: number) => Math.round(n * 100) / 100

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const { venda_id } = await req.json().catch(() => ({})) as { venda_id?: string }
  if (!venda_id) return NextResponse.json({ error: 'Informe a venda.' }, { status: 400 })

  const { data: venda } = await supabase.from('vendas').select('*').eq('id', venda_id).eq('user_id', user.id).single()
  if (!venda) return NextResponse.json({ error: 'Venda não encontrada.' }, { status: 404 })
  if (venda.status !== 'concluida') return NextResponse.json({ error: 'Só é possível emitir o cupom de uma venda concluída.' }, { status: 400 })
  if (venda.nfce_status === 'autorizada') {
    return NextResponse.json({ ok: true, status: 'autorizada', numero: venda.nfce_numero, serie: venda.nfce_serie, chave: venda.nfce_chave })
  }

  if (!isTokenConfigured()) return NextResponse.json({ error: 'Token Fiscal Contora não configurado.' }, { status: 400 })

  const [{ data: cfg }, { data: perfil }] = await Promise.all([
    supabase.from('fiscal_config')
      .select('contora_company_id, ambiente, regime_tributario, nfce_csc_ok, numero_proximo_nfce, serie_nfce')
      .eq('user_id', user.id).single(),
    supabase.from('perfil_empresa').select('regime_tributario').eq('user_id', user.id).single(),
  ])
  if (!cfg?.contora_company_id) return NextResponse.json({ error: 'Ative o módulo fiscal e cadastre a empresa em Configurações > Fiscal.' }, { status: 400 })
  if (!cfg.nfce_csc_ok) return NextResponse.json({ error: 'Cadastre o CSC da NFC-e na página NFC-e antes de emitir o cupom.' }, { status: 400 })
  const ambiente = (cfg.ambiente as 'homologacao' | 'producao' | undefined) ?? 'homologacao'
  const companyId = cfg.contora_company_id as string

  // Cupom já enviado e ainda em processamento: só consulta o andamento, não reemite.
  if (venda.nfce_document_id && venda.nfce_status === 'processando') {
    const r = await consultarNFe(companyId, venda.nfce_document_id, (venda.nfce_ambiente as 'homologacao' | 'producao') ?? ambiente)
    return await gravarResultado(supabase, venda.id, user.id, venda.nfce_document_id, r, venda.nfce_numero, venda.nfce_serie, ambiente)
  }

  const [{ data: itensVenda }, { data: pagamentosVenda }] = await Promise.all([
    supabase.from('vendas_itens').select('*').eq('venda_id', venda.id).eq('user_id', user.id).eq('cancelado', false).order('created_at'),
    supabase.from('vendas_pagamentos').select('*').eq('venda_id', venda.id).eq('user_id', user.id),
  ])
  if (!itensVenda?.length) return NextResponse.json({ error: 'A venda não tem itens.' }, { status: 400 })

  const { data: produtos } = await supabase
    .from('produtos_fiscais')
    .select('id, descricao, ncm, cfop, unidade, icms_origem, icms_csosn')
    .eq('user_id', user.id)
    .in('id', itensVenda.map((i) => i.produto_id))
  const porId = new Map((produtos ?? []).map((p) => [p.id as string, p]))

  const faltando = produtosSemCadastroFiscal(itensVenda.map((i) => porId.get(i.produto_id) ?? { id: i.produto_id, descricao: i.nome_produto }))
  if (faltando.length) return NextResponse.json({ error: mensagemProdutosSemCadastro(faltando) }, { status: 422 })

  const erroRegime = validarEmissaoNfe({
    regimePerfil: perfil?.regime_tributario,
    regimeContora: cfg.regime_tributario,
    csosnItens: itensVenda.map((i) => porId.get(i.produto_id)?.icms_csosn),
  })
  if (erroRegime) return NextResponse.json({ error: erroRegime }, { status: 422 })

  // Itens: valor de cada um já com o desconto do item; o desconto geral da venda é rateado.
  const brutos = itensVenda.map((i) => arred(Number(i.quantidade) * Number(i.preco_unitario) - Number(i.desconto_item ?? 0)))
  const rateio = ratearDescontoGeral(brutos, Number(venda.desconto ?? 0))
  const itens: ItemNFe[] = itensVenda.map((it, idx) => {
    const p = porId.get(it.produto_id)!
    const descontoTotal = arred(Number(it.desconto_item ?? 0) + rateio[idx])
    return {
      codigo_produto: String(it.produto_id).slice(0, 8),
      descricao: it.nome_produto,
      codigo_ncm: String(p.ncm).replace(/\D/g, ''),
      cfop: p.cfop || '5102',
      unidade_comercial: p.unidade || 'UN',
      quantidade_comercial: Number(it.quantidade),
      valor_unitario_comercial: Number(it.preco_unitario),
      valor_desconto: descontoTotal || undefined,
      ...tributacaoItem('1', { icms_origem: p.icms_origem, icms_csosn: p.icms_csosn }),
      // NFC-e do Simples/MEI: PIS e COFINS "49 - outras operações de saída" (exemplo da Contora)
      pis_situacao_tributaria: '49',
      cofins_situacao_tributaria: '49',
    } as ItemNFe
  })
  const totalCupom = arred(brutos.reduce((s, v) => s + v, 0) - rateio.reduce((s, v) => s + v, 0))
  if (Math.abs(totalCupom - Number(venda.total)) > 0.01) {
    return NextResponse.json({ error: `O total dos itens (R$ ${totalCupom.toFixed(2)}) difere do total da venda (R$ ${Number(venda.total).toFixed(2)}). Confira a venda antes de emitir.` }, { status: 422 })
  }

  // Tipo de cada forma de pagamento (o registro da venda guarda só o nome).
  const idsForma = (pagamentosVenda ?? []).map((p) => p.forma_pagamento_id).filter(Boolean)
  const { data: formas } = idsForma.length
    ? await supabase.from('formas_pagamento').select('id, tipo').in('id', idsForma)
    : { data: [] as Array<{ id: string; tipo: string }> }
  const tipoForma = new Map((formas ?? []).map((f) => [f.id as string, f.tipo as string]))
  const payments = (pagamentosVenda ?? []).map((p) => {
    const m = meioPagamentoNfce(tipoForma.get(p.forma_pagamento_id), p.forma_pagamento_nome)
    // O PDV guarda o valor que quitou a venda e o troco à parte. O cupom leva o valor entregue
    // (valor + troco, só no dinheiro); a API calcula o troco do excedente.
    const entregue = m.method === '01' ? Number(p.valor) + Number(p.troco ?? 0) : Number(p.valor)
    return { method: m.method, indicator: m.indicator, amount: arred(entregue) }
  })
  const erroPag = validarPagamentosNfce(totalCupom, payments)
  if (erroPag) return NextResponse.json({ error: erroPag }, { status: 422 })

  // Reserva a tentativa (evita dois cliques emitirem duas vezes).
  const { data: reservada } = await supabase.from('vendas')
    .update({ nfce_status: 'emitindo', nfce_tentativas: (venda.nfce_tentativas ?? 0) + 1 })
    .eq('id', venda.id).eq('user_id', user.id)
    .or('nfce_status.is.null,nfce_status.eq.pendente,nfce_status.eq.rejeitada')
    .select('id').single()
  if (!reservada) return NextResponse.json({ error: 'Este cupom já está sendo emitido. Aguarde alguns segundos.' }, { status: 409 })

  const numero = venda.nfce_numero ?? cfg.numero_proximo_nfce ?? 1
  const serie = venda.nfce_serie ?? cfg.serie_nfce ?? '1'

  let retorno
  try {
    retorno = await emitirNFe({
      companyId, ambiente, documentType: 'nfce',
      series: Number(serie) || 1, number: Number(numero),
      natureza_operacao: 'Venda ao consumidor',
      operation_type: 'saida', consumidor_final: true, presence_indicator: 1,
      itens, payments,
      idempotencyKey: `venda-${venda.id}-nfce-${(venda.nfce_tentativas ?? 0) + 1}`,
    })
  } catch (e) {
    return await marcarPendente(supabase, venda.id, user.id, `Falha de comunicação com a Contora: ${e instanceof Error ? e.message : 'erro desconhecido'}`, numero, serie)
  }

  if ((retorno.erros && retorno.erros.length) || !retorno.documentId) {
    const msg = retorno.erros?.map((e) => `[${e.codigo}] ${e.mensagem}`).join('; ') ?? 'A Contora não retornou o id do documento.'
    return await marcarPendente(supabase, venda.id, user.id, msg, numero, serie)
  }

  // Documento criado: a numeração deste cupom está consumida.
  await supabase.from('fiscal_config').update({
    numero_proximo_nfce: Math.max(Number(cfg.numero_proximo_nfce ?? 1), Number(numero) + 1),
    updated_at: new Date().toISOString(),
  }).eq('user_id', user.id)

  const emProcessamento = (r: { processing_status?: string }) => ['queued', 'processing', 'draft'].includes(r.processing_status ?? '')
  let resultado = retorno
  try {
    for (let i = 0; i < 4 && emProcessamento(resultado); i++) {
      await new Promise((r) => setTimeout(r, 2000))
      resultado = await consultarNFe(companyId, retorno.documentId, ambiente)
    }
  } catch {
    // não perde o documento: grava como "processando" e a consulta seguinte resolve
  }
  return await gravarResultado(supabase, venda.id, user.id, retorno.documentId, resultado, Number(numero), String(serie), ambiente)
}

type Sb = Awaited<ReturnType<typeof createClient>>

async function marcarPendente(supabase: Sb, vendaId: string, userId: string, erro: string, numero: number, serie: string) {
  await supabase.from('vendas').update({ nfce_status: 'pendente', nfce_erro: erro, nfce_numero: numero, nfce_serie: serie })
    .eq('id', vendaId).eq('user_id', userId)
  return NextResponse.json({ ok: false, status: 'pendente', error: erro }, { status: 422 })
}

async function gravarResultado(
  supabase: Sb, vendaId: string, userId: string, documentId: string,
  r: Awaited<ReturnType<typeof consultarNFe>>, numero: number, serie: string, ambiente: string,
) {
  const autorizada = r.status === 'authorized'
  const rejeitada = !autorizada && (r.processing_status === 'error' || r.status === 'error' || !!r.erros?.length)
  const status = autorizada ? 'autorizada' : rejeitada ? 'rejeitada' : 'processando'
  const erro = autorizada ? null : (r.erros?.map((e) => e.mensagem).join('; ') ?? r.mensagem_sefaz ?? null)
  await supabase.from('vendas').update({
    nfce_status: status,
    nfce_erro: erro,
    nfce_numero: numero,
    nfce_serie: serie,
    nfce_chave: r.chave_nfe ?? null,
    nfce_document_id: rejeitada ? null : documentId,
    nfce_ambiente: ambiente,
    nfce_emitida_em: autorizada ? new Date().toISOString() : null,
  }).eq('id', vendaId).eq('user_id', userId)
  return NextResponse.json({
    ok: autorizada, status, numero, serie, chave: r.chave_nfe,
    mensagem_sefaz: r.mensagem_sefaz, error: erro ?? undefined,
  }, { status: rejeitada ? 422 : 200 })
}
