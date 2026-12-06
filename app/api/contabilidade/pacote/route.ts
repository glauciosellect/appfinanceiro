import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { baixarArtefato, type TipoDocumentoArtefato } from '@/lib/fiscal/contora'
import { intervaloDoMes } from '@/lib/contabilidade/csv'
import { montarZip, nomeSeguro, type ArquivoZip } from '@/lib/contabilidade/zip'

export const dynamic = 'force-dynamic'
export const maxDuration = 120

const LIMITE_NOTAS = 300

// Pacote do mês para o contador: XMLs das notas autorizadas e canceladas (NF-e, NFS-e, NFC-e) em pastas por tipo.
export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const mes = new URL(req.url).searchParams.get('mes') ?? ''
  const iv = intervaloDoMes(mes)
  if (!iv) return NextResponse.json({ error: 'Informe mes (AAAA-MM)' }, { status: 400 })

  const [{ data: cfg }, nfe, nfse, nfce] = await Promise.all([
    supabase.from('fiscal_config').select('contora_company_id, ambiente').eq('user_id', user.id).single(),
    supabase.from('nfe_emitidas').select('id,numero,contora_document_id,status').eq('user_id', user.id)
      .gte('data_emissao', iv.inicio).lt('data_emissao', iv.fim).in('status', ['emitida', 'autorizada', 'cancelada']),
    supabase.from('nfse').select('id,numero,contora_document_id,status').eq('user_id', user.id)
      .gte('data_emissao', iv.inicio).lt('data_emissao', iv.fim).in('status', ['autorizada', 'cancelada']),
    supabase.from('vendas').select('id,nfce_numero,nfce_document_id,nfce_status').eq('user_id', user.id)
      .gte('nfce_emitida_em', iv.inicio).lt('nfce_emitida_em', iv.fim).in('nfce_status', ['autorizada', 'cancelada']),
  ])
  if (!cfg?.contora_company_id) return NextResponse.json({ error: 'Empresa fiscal não ativada' }, { status: 404 })
  if (nfe.error || nfse.error || nfce.error) return NextResponse.json({ error: 'Erro ao ler as notas' }, { status: 500 })

  type Item = { tipo: TipoDocumentoArtefato; pasta: string; numero: string; doc: string | null; status: string }
  const itens: Item[] = [
    ...(nfe.data ?? []).map((n) => ({ tipo: 'nfe' as const, pasta: 'NF-e', numero: String(n.numero ?? n.id), doc: n.contora_document_id as string | null, status: String(n.status) })),
    ...(nfse.data ?? []).map((n) => ({ tipo: 'nfse' as const, pasta: 'NFS-e', numero: String(n.numero ?? n.id), doc: n.contora_document_id as string | null, status: String(n.status) })),
    ...(nfce.data ?? []).map((n) => ({ tipo: 'nfce' as const, pasta: 'NFC-e', numero: String(n.nfce_numero ?? n.id), doc: n.nfce_document_id as string | null, status: String(n.nfce_status) })),
  ]
  if (itens.length > LIMITE_NOTAS) {
    return NextResponse.json({ error: `Mais de ${LIMITE_NOTAS} notas no mês. Fale com o suporte para gerar em partes.` }, { status: 413 })
  }

  const ambiente = (cfg.ambiente as 'homologacao' | 'producao' | undefined) ?? 'homologacao'
  const arquivos: ArquivoZip[] = []
  const faltando: string[] = []

  for (let i = 0; i < itens.length; i += 5) {
    const lote = itens.slice(i, i + 5)
    const res = await Promise.all(lote.map(async (it) => {
      if (!it.doc) return null
      try { return await baixarArtefato(cfg.contora_company_id, it.tipo, it.doc, 'xml_authorized', ambiente) } catch { return null }
    }))
    lote.forEach((it, k) => {
      const r = res[k]
      const rotulo = `${it.pasta} ${it.numero} (${it.status})`
      if (!r) { faltando.push(rotulo); return }
      const sub = it.status === 'cancelada' ? `${it.pasta}/canceladas` : it.pasta
      arquivos.push({ caminho: `xml/${sub}/${nomeSeguro(it.numero)}.xml`, conteudo: new Uint8Array(r.buffer) })
    })
  }

  arquivos.push({
    caminho: 'LEIAME.txt',
    conteudo: [
      `Pacote do contador, mês ${mes}`,
      `Notas encontradas: ${itens.length}. XMLs incluídos: ${itens.length - faltando.length}.`,
      faltando.length ? `Sem XML disponível (baixe na tela da nota):\r\n- ${faltando.join('\r\n- ')}` : 'Todos os XMLs foram incluídos.',
      'Notas canceladas ficam na subpasta "canceladas" de cada tipo.',
      'As planilhas do mês (relação de notas, vendas e serviços, livro caixa) são baixadas na tela Contabilidade.',
      'Este pacote organiza os dados do sistema e não substitui a escrituração feita pelo contador.',
    ].join('\r\n'),
  })

  const zip = montarZip(arquivos)
  return new NextResponse(new Uint8Array(zip), {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="pacote-contador-${mes}.zip"`,
    },
  })
}
