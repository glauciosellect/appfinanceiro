import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { emitirNFSe } from '@/lib/fiscal/contora'
import { buscarCodigoMunicipio } from '@/lib/fiscal/ibge'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const body = await req.json()
  const {
    tomador_razao_social,
    tomador_cnpj,
    tomador_cpf,
    tomador_email,
    tomador_telefone,
    tomador_logradouro,
    tomador_numero,
    tomador_complemento,
    tomador_bairro,
    tomador_municipio,
    tomador_uf,
    tomador_cep,
    valor_servicos,
    iss_retido,
    aliquota_iss,
    codigo_servico,
    codigo_lc116,
    codigo_complementar_municipal,
    discriminacao,
    data_competencia,
    codigo_cnae,
    ibs_cbs_situacao_tributaria,
    ibs_cbs_classificacao_tributaria,
    codigo_indicador_operacao,
    codigo_nbs,
  } = body

  // Dados fiscais do prestador (por cliente — multi-tenant)
  const { data: fiscalConfig } = await supabase
    .from('fiscal_config')
    .select('numero_proximo_nfse, serie_nfse, contora_company_id, ambiente, regime_tributario')
    .eq('user_id', user.id)
    .single()

  if (!fiscalConfig?.contora_company_id) {
    return NextResponse.json({ error: 'Ative o módulo fiscal e cadastre a empresa antes de emitir' }, { status: 400 })
  }

  // Próximo número RPS
  const { data: ultimaRow } = await supabase
    .from('nfse')
    .select('numero_rps')
    .eq('user_id', user.id)
    .order('numero_rps', { ascending: false })
    .limit(1)
    .single()

  const baseRps = fiscalConfig?.numero_proximo_nfse ?? 1
  const ultimoRps = (ultimaRow?.numero_rps ?? 0) as number
  const numero_rps = Math.max(baseRps, ultimoRps + 1)
  const data_emissao = new Date().toISOString()
  const ambiente = (fiscalConfig.ambiente as 'homologacao' | 'producao' | undefined) ?? 'homologacao'

  const tomadorCodigoMunicipio = tomador_logradouro
    ? await buscarCodigoMunicipio(tomador_municipio, tomador_uf)
    : null

  const regimeSimplesOuMei = ['simples', 'mei'].includes(String(fiscalConfig.regime_tributario ?? ''))

  const codigoLc116Digits: string = codigo_lc116 ? codigo_lc116.replace(/\D/g, '') : ''

  const payload = {
    companyId: fiscalConfig.contora_company_id as string,
    ambiente,
    number: numero_rps,
    tomador_razao_social,
    tomador_cnpj,
    tomador_cpf,
    tomador_email,
    tomador_logradouro,
    tomador_numero,
    tomador_bairro,
    tomador_codigo_municipio: tomadorCodigoMunicipio ?? undefined,
    tomador_uf,
    tomador_cep,
    valor_servicos: Number(valor_servicos),
    iss_withheld: Boolean(iss_retido),
    // Simples/MEI: o ISS é recolhido no DAS e a nota sai sem alíquota (como no
    // Emissor Nacional). Mandar alíquota aqui só cria motivo de rejeição.
    iss_rate: regimeSimplesOuMei ? undefined : aliquota_iss ? Number(aliquota_iss) : undefined,
    // codigo_lc116 aqui vem do catálogo de serviços do formulário (campo
    // codigoMunicipal) já como o cTribNac de 6 dígitos (item+subitem+
    // desdobramento) da tabela oficial do Sistema Nacional NFS-e — não é o
    // item curto da LC116 (ex: "14.06", em codigo_servico), que está em
    // formato antigo e não é aceito pela validação nacional.
    // codigo_complementar_municipal (cTribMun) NÃO é opcional em todo
    // município: um mesmo cTribNac pode ter mais de um desdobramento
    // municipal (ex: Juiz de Fora exige "006" para 140601 — descoberto via
    // erro E0312/E0314 depois de tentar omitir). Cada item do catálogo só
    // deve preencher esse campo com um valor confirmado no Emissor
    // Nacional para o município do prestador — sem confirmação, fica de
    // fora e o próprio erro da Contora aponta se falta.
    national_tax_code: codigoLc116Digits.length >= 6 ? codigoLc116Digits.slice(0, 6) : undefined,
    municipal_tax_code: codigo_complementar_municipal ?? undefined,
    nbs_code: codigo_nbs ?? undefined,
    cnae: codigo_cnae ?? undefined,
    descricao: discriminacao,
  }

  let retorno
  try {
    retorno = await emitirNFSe(payload)
    console.log('[emitir-nfse] payload:', JSON.stringify(payload))
    console.log('[emitir-nfse] retorno Fiscal Contora:', JSON.stringify(retorno))
  } catch (err) {
    console.error('[emitir-nfse] erro:', err)
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }

  // A Contora processa em fila (draft -> dispatch -> autorizado/erro de forma
  // assíncrona) — o status inicial normalmente é "processando" e
  // app/api/nfse/sincronizar faz o polling até autorizar.
  const statusMap: Record<string, string> = {
    authorized: 'autorizada',
    authorize_pending: 'processando',
    queued: 'processando',
    processing: 'processando',
    error: 'erro',
    cancelled: 'cancelada',
  }
  const temErro = Boolean(retorno.erros && retorno.erros.length > 0)
  // Toda tentativa é gravada, inclusive a rejeitada: sem isso uma recusa da
  // Contora (422) não deixava rastro no app, só no console deles.
  const status = temErro
    ? 'erro'
    : statusMap[retorno.processing_status ?? retorno.status ?? ''] ?? 'processando'
  const erro = retorno.erros?.map(e => `[${e.codigo}] ${e.mensagem}`).join('; ')

  const enderecoTomador = [tomador_logradouro, tomador_numero, tomador_complemento, tomador_bairro]
    .filter(Boolean).join(', ')
  const cidadeTomador = tomador_municipio
    ? `${tomador_municipio}${tomador_uf ? '/' + tomador_uf : ''}${tomador_cep ? ' - ' + tomador_cep : ''}`
    : null

  const { data: nfseRow, error: dbError } = await supabase
    .from('nfse')
    .insert({
      user_id: user.id,
      contora_document_id: retorno.documentId,
      numero: retorno.numero,
      numero_rps,
      serie_rps: 'RPS',
      status,
      tomador_razao_social,
      tomador_cnpj_cpf: tomador_cnpj ?? tomador_cpf,
      tomador_email,
      tomador_telefone: tomador_telefone ?? null,
      tomador_endereco: enderecoTomador || null,
      tomador_cidade: cidadeTomador ?? null,
      valor_servicos: Number(valor_servicos),
      valor_iss: aliquota_iss ? (Number(valor_servicos) * Number(aliquota_iss)) / 100 : null,
      valor_liquido: iss_retido
        ? Number(valor_servicos) - (aliquota_iss ? (Number(valor_servicos) * Number(aliquota_iss)) / 100 : 0)
        : Number(valor_servicos),
      aliquota_iss: aliquota_iss ? Number(aliquota_iss) : null,
      iss_retido: Boolean(iss_retido),
      discriminacao,
      codigo_servico,
      codigo_lc116,
      data_emissao,
      data_competencia,
      codigo_verificacao: retorno.codigo_verificacao,
      ambiente,
      erro_mensagem: erro ?? null,
      payload_enviado: payload,
      retorno_provedor: retorno,
    })
    .select()
    .single()

  if (dbError) {
    console.error('Erro ao salvar NFS-e no banco:', dbError)
  }

  if (temErro) {
    console.error('[emitir-nfse] erro Fiscal Contora:', erro)
    return NextResponse.json({ ok: false, error: erro, retorno, nfse: nfseRow }, { status: 422 })
  }

  return NextResponse.json({ ok: true, status, retorno, nfse: nfseRow })
}
