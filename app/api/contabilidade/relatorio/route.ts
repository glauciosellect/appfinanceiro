import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { intervaloDoMes, paraCsv, dataBr } from '@/lib/contabilidade/csv'

export const dynamic = 'force-dynamic'

const TIPOS = ['notas', 'vendas-servicos', 'livro-caixa'] as const
type Tipo = (typeof TIPOS)[number]

// Planilhas mensais para o contador (CSV). Só o dono dos dados (RLS + filtro por user_id).
export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const tipo = searchParams.get('tipo') as Tipo | null
  const mes = searchParams.get('mes') ?? ''
  const iv = intervaloDoMes(mes)
  if (!tipo || !TIPOS.includes(tipo) || !iv) {
    return NextResponse.json({ error: 'Informe tipo (notas, vendas-servicos, livro-caixa) e mes (AAAA-MM)' }, { status: 400 })
  }

  let csv = ''

  if (tipo === 'notas') {
    const [nfe, nfse, nfce] = await Promise.all([
      supabase.from('nfe_emitidas').select('numero,serie,chave_acesso,data_emissao,destinatario,cnpj_destinatario,valor_total,status,ambiente')
        .eq('user_id', user.id).gte('data_emissao', iv.inicio).lt('data_emissao', iv.fim).in('status', ['emitida', 'autorizada', 'cancelada']),
      supabase.from('nfse').select('numero,serie_rps,codigo_verificacao,data_emissao,tomador_razao_social,tomador_cnpj_cpf,valor_servicos,valor_iss,status,ambiente')
        .eq('user_id', user.id).gte('data_emissao', iv.inicio).lt('data_emissao', iv.fim).in('status', ['autorizada', 'cancelada']),
      supabase.from('vendas').select('nfce_numero,nfce_serie,nfce_chave,nfce_emitida_em,total,nfce_status,nfce_ambiente')
        .eq('user_id', user.id).gte('nfce_emitida_em', iv.inicio).lt('nfce_emitida_em', iv.fim).in('nfce_status', ['autorizada', 'cancelada']),
    ])
    if (nfe.error || nfse.error || nfce.error) return NextResponse.json({ error: 'Erro ao ler as notas' }, { status: 500 })
    const linhas: unknown[][] = [
      ...(nfe.data ?? []).map((n) => ['NF-e', n.numero, n.serie, dataBr(n.data_emissao), n.destinatario, n.cnpj_destinatario, Number(n.valor_total ?? 0), '', n.status, n.ambiente, n.chave_acesso]),
      ...(nfse.data ?? []).map((n) => ['NFS-e', n.numero, n.serie_rps, dataBr(n.data_emissao), n.tomador_razao_social, n.tomador_cnpj_cpf, Number(n.valor_servicos ?? 0), Number(n.valor_iss ?? 0), n.status, n.ambiente, n.codigo_verificacao]),
      ...(nfce.data ?? []).map((n) => ['NFC-e', n.nfce_numero, n.nfce_serie, dataBr(n.nfce_emitida_em), 'Consumidor', '', Number(n.total ?? 0), '', n.nfce_status, n.nfce_ambiente, n.nfce_chave]),
    ]
    linhas.sort((a, b) => String(a[3]).split('/').reverse().join('').localeCompare(String(b[3]).split('/').reverse().join('')))
    csv = paraCsv(['Tipo', 'Número', 'Série', 'Data de emissão', 'Cliente', 'CPF/CNPJ', 'Valor', 'ISS', 'Situação', 'Ambiente', 'Chave / Código de verificação'], linhas)
  }

  if (tipo === 'vendas-servicos') {
    const [vendas, nfse] = await Promise.all([
      supabase.from('vendas').select('numero_sequencial,created_at,subtotal,desconto,total,nfce_status,nfce_numero')
        .eq('user_id', user.id).eq('status', 'concluida').gte('created_at', iv.inicio).lt('created_at', iv.fim).order('created_at'),
      supabase.from('nfse').select('numero,data_emissao,tomador_razao_social,discriminacao,valor_servicos,valor_iss,iss_retido,status')
        .eq('user_id', user.id).eq('status', 'autorizada').gte('data_emissao', iv.inicio).lt('data_emissao', iv.fim).order('data_emissao'),
    ])
    if (vendas.error || nfse.error) return NextResponse.json({ error: 'Erro ao ler vendas e serviços' }, { status: 500 })
    const linhas: unknown[][] = [
      ...(vendas.data ?? []).map((v) => ['Venda (PDV)', v.numero_sequencial, dataBr(v.created_at), 'Consumidor', '', Number(v.subtotal ?? 0), Number(v.desconto ?? 0), Number(v.total ?? 0), '', v.nfce_status === 'autorizada' ? `NFC-e ${v.nfce_numero ?? ''}` : 'Sem nota fiscal']),
      ...(nfse.data ?? []).map((s) => ['Serviço (NFS-e)', s.numero, dataBr(s.data_emissao), s.tomador_razao_social, s.discriminacao, Number(s.valor_servicos ?? 0), 0, Number(s.valor_servicos ?? 0), Number(s.valor_iss ?? 0), s.iss_retido ? 'ISS retido' : 'NFS-e']),
    ]
    csv = paraCsv(['Origem', 'Número', 'Data', 'Cliente', 'Descrição', 'Valor bruto', 'Desconto', 'Valor líquido', 'ISS', 'Documento'], linhas)
  }

  if (tipo === 'livro-caixa') {
    const { data, error } = await supabase.from('vw_fluxo_caixa').select('data,descricao,conta_nome,entrada,saida')
      .eq('user_id', user.id).eq('realizado', true).gte('data', iv.inicio).lt('data', iv.fim).order('data')
    if (error) return NextResponse.json({ error: 'Erro ao ler o caixa' }, { status: 500 })
    let saldo = 0
    const linhas = (data ?? []).map((m) => {
      const e = Number(m.entrada ?? 0), s = Number(m.saida ?? 0)
      saldo += e - s
      return [dataBr(m.data), m.descricao, m.conta_nome, e, s, saldo]
    })
    csv = paraCsv(['Data', 'Histórico', 'Conta', 'Entrada', 'Saída', 'Saldo acumulado do mês'], linhas)
  }

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${tipo}-${mes}.csv"`,
    },
  })
}
