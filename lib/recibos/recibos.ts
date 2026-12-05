import { createClient } from '@/lib/supabase/client'
import { getIntroConfig } from '@/lib/intro/config'
import { getPerfilEmpresa } from '@/lib/supabase/perfil-empresa'
import { valorPorExtenso } from '@/lib/orcamento/extenso'
import { formatCurrency } from '@/lib/utils'

export interface EmissorRecibo {
  nome: string
  documento: string
  endereco: string
  telefone: string
  email: string
  logo_url: string
}

export interface ReciboCliente {
  id: string
  numero: string
  token_publico: string
  pedido_id: string | null
  cliente_id: string | null
  cliente_nome: string
  cliente_documento: string
  valor: number
  saldo: number | null
  forma_pagamento: string
  referente: string
  data_recibo: string
  emissor: EmissorRecibo
  assinatura: string | null
  cancelado_em: string | null
  created_at: string
}

/** O que a página pública devolve (sem ids internos e sem telefone do cliente). */
export type ReciboPublico = Pick<ReciboCliente,
  'numero' | 'cliente_nome' | 'cliente_documento' | 'valor' | 'saldo' | 'forma_pagamento' | 'referente' | 'data_recibo' | 'emissor' | 'assinatura' | 'cancelado_em' | 'created_at'>

export function linkRecibo(origin: string, token: string): string {
  return `${origin}/recibo-cliente/${token}`
}

export function mensagemWhatsAppRecibo(r: Pick<ReciboCliente, 'cliente_nome' | 'valor' | 'numero' | 'emissor' | 'saldo'>, link: string): string {
  const primeiro = r.cliente_nome.trim().split(/\s+/)[0] || 'tudo bem'
  return `Olá, ${primeiro}! Segue o recibo nº ${r.numero} de ${formatCurrency(r.valor)} (${valorPorExtenso(r.valor)})` +
    `${r.emissor.nome ? ' de ' + r.emissor.nome : ''}.\nPara conferir e salvar em PDF: ${link}`
}

/** Dados da empresa como estão cadastrados agora (PRO/PREMIUM: perfil da empresa; INTRO: configuração da loja). */
export async function carregarEmissor(userId: string): Promise<EmissorRecibo> {
  const [perfil, intro] = await Promise.all([getPerfilEmpresa(userId).catch(() => null), getIntroConfig(userId).catch(() => null)])
  const partesEndereco = perfil
    ? [perfil.logradouro && `${perfil.logradouro}${perfil.numero ? ', ' + perfil.numero : ''}`, perfil.bairro, perfil.cidade && `${perfil.cidade}${perfil.uf ? '/' + perfil.uf : ''}`, perfil.cep].filter(Boolean)
    : []
  return {
    nome: perfil?.nome_fantasia || perfil?.razao_social || intro?.nome_loja || '',
    documento: perfil?.cnpj_cpf || intro?.cnpj_cpf || '',
    endereco: partesEndereco.length ? partesEndereco.join(' - ') : intro?.endereco || '',
    telefone: perfil?.telefone || intro?.telefone || '',
    email: perfil?.email_comercial || '',
    logo_url: perfil?.logo_url || intro?.logo_url || '',
  }
}

export interface NovoRecibo {
  pedido_id?: string | null
  cliente_id?: string | null
  cliente_nome: string
  cliente_documento?: string
  valor: number
  saldo?: number | null
  forma_pagamento: string
  referente: string
  data_recibo: string
  emissor: EmissorRecibo
  assinatura?: string | null
}

export async function criarRecibo(userId: string, r: NovoRecibo): Promise<ReciboCliente> {
  const { data, error } = await createClient().from('recibos_cliente').insert({
    user_id: userId,
    pedido_id: r.pedido_id ?? null,
    cliente_id: r.cliente_id ?? null,
    cliente_nome: r.cliente_nome.trim(),
    cliente_documento: r.cliente_documento ?? '',
    valor: r.valor,
    saldo: r.saldo ?? null,
    forma_pagamento: r.forma_pagamento,
    referente: r.referente,
    data_recibo: r.data_recibo,
    emissor: r.emissor,
    assinatura: r.assinatura ?? null,
  }).select().single()
  if (error) throw error
  return data as ReciboCliente
}

export async function listarRecibos(userId: string): Promise<ReciboCliente[]> {
  const { data, error } = await createClient().from('recibos_cliente').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(200)
  if (error) throw error
  return (data ?? []) as ReciboCliente[]
}

export async function cancelarRecibo(userId: string, id: string): Promise<void> {
  const { error } = await createClient().from('recibos_cliente').update({ cancelado_em: new Date().toISOString() }).eq('id', id).eq('user_id', userId)
  if (error) throw error
}

export async function getReciboPublico(token: string): Promise<ReciboPublico | null> {
  const { data, error } = await createClient().rpc('get_recibo_cliente_publico', { p_token: token })
  if (error || !data) return null
  return data as ReciboPublico
}
