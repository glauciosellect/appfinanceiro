import { createClient } from '@/lib/supabase/client'
import type { EquipeMembro, FiscalConfig, Pedido, PedidoFormData, PedidoItem, PedidoItemFormData, StatusPedido } from '@/types'

export async function getPedidos(
  userId: string,
  filters?: { status?: StatusPedido; clienteId?: string; busca?: string }
): Promise<Pedido[]> {
  const supabase = createClient()
  let query = supabase
    .from('pedidos')
    .select('*, clientes(id, nome, telefone, email, cpf_cnpj, endereco, numero, complemento, bairro, cidade, estado, cep)')
    .eq('user_id', userId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })

  if (filters?.status) query = query.eq('status', filters.status)
  if (filters?.clienteId) query = query.eq('cliente_id', filters.clienteId)
  if (filters?.busca) {
    query = query.or(`numero_sequencial.ilike.%${filters.busca}%,referencia.ilike.%${filters.busca}%`)
  }

  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as Pedido[]
}

export async function getPedidoById(userId: string, id: string): Promise<Pedido | null> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('pedidos')
    .select('*, clientes(id, nome, telefone, email, cpf_cnpj, endereco, numero, complemento, bairro, cidade, estado, cep)')
    .eq('id', id)
    .eq('user_id', userId)
    .single()
  if (error) return null
  return data as Pedido
}

export async function getPedidoComItens(
  userId: string,
  id: string
): Promise<{ pedido: Pedido; itens: PedidoItem[] } | null> {
  const pedido = await getPedidoById(userId, id)
  if (!pedido) return null

  const supabase = createClient()
  const { data, error } = await supabase
    .from('pedido_itens')
    .select('*')
    .eq('pedido_id', id)
    .eq('user_id', userId)
    .order('created_at')
  if (error) throw error

  return { pedido, itens: (data ?? []) as PedidoItem[] }
}

export async function getContadorPorStatus(userId: string): Promise<Record<StatusPedido, number>> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('pedidos')
    .select('status')
    .eq('user_id', userId)
    .is('deleted_at', null)
  if (error) throw error

  const contador: Record<StatusPedido, number> = {
    pendente: 0,
    aguardando_pagamento: 0,
    concluido: 0,
    cancelado: 0,
  }
  for (const row of (data ?? []) as { status: StatusPedido }[]) {
    contador[row.status] = (contador[row.status] ?? 0) + 1
  }
  return contador
}

export async function gerarNumeroSequencial(userId: string): Promise<string> {
  const supabase = createClient()
  const anoAtual = new Date().getFullYear()
  const { count, error } = await supabase
    .from('pedidos')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .like('numero_sequencial', `%-${anoAtual}`)
  if (error) throw error
  const proximo = (count ?? 0) + 1
  return `${String(proximo).padStart(3, '0')}-${anoAtual}`
}

export async function createPedido(userId: string, formData?: Partial<PedidoFormData>): Promise<Pedido> {
  const supabase = createClient()
  const numero_sequencial = await gerarNumeroSequencial(userId)
  const hoje = new Date().toISOString().split('T')[0]

  const { data, error } = await supabase
    .from('pedidos')
    .insert({
      user_id: userId,
      numero_sequencial,
      cliente_id: formData?.cliente_id,
      data_pedido: formData?.data_pedido ?? hoje,
      referencia: formData?.referencia,
      observacoes: formData?.observacoes,
      status: 'pendente',
      validade_dias: formData?.validade_dias ?? null,
      desconto_tipo: formData?.desconto_tipo ?? 'percentual',
      desconto_valor: formData?.desconto_valor ?? 0,
      subtotal: 0,
      total: 0,
    })
    .select('*, clientes(id, nome, telefone, email, cpf_cnpj, endereco, numero, complemento, bairro, cidade, estado, cep)')
    .single()
  if (error) throw error
  return data as Pedido
}

export async function updatePedido(
  userId: string,
  id: string,
  formData: Partial<PedidoFormData>
): Promise<Pedido> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('pedidos')
    .update(formData)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*, clientes(id, nome, telefone, email, cpf_cnpj, endereco, numero, complemento, bairro, cidade, estado, cep)')
    .single()
  if (error) throw error
  return data as Pedido
}

export async function updateStatusPedido(userId: string, id: string, status: StatusPedido): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from('pedidos')
    .update({ status })
    .eq('id', id)
    .eq('user_id', userId)
  if (error) throw error
}

export async function excluirPedido(userId: string, id: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from('pedidos')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', userId)
  if (error) throw error
}

function calcularSubtotalItem(item: {
  quantidade: number
  preco_unitario: number
  desconto_tipo: 'percentual' | 'valor'
  desconto_valor: number
}): number {
  const bruto = item.quantidade * item.preco_unitario
  const desconto =
    item.desconto_tipo === 'percentual' ? bruto * (item.desconto_valor / 100) : item.desconto_valor
  return bruto - desconto
}

export async function addItemPedido(
  userId: string,
  pedidoId: string,
  item: PedidoItemFormData
): Promise<PedidoItem> {
  const supabase = createClient()
  const subtotal = calcularSubtotalItem(item)

  const { data, error } = await supabase
    .from('pedido_itens')
    .insert({ ...item, pedido_id: pedidoId, user_id: userId, subtotal })
    .select()
    .single()
  if (error) throw error

  await recalcularTotaisPedido(userId, pedidoId)
  return data as PedidoItem
}

export async function updateItemPedido(
  userId: string,
  itemId: string,
  item: Partial<PedidoItemFormData>
): Promise<PedidoItem> {
  const supabase = createClient()

  const { data: atual, error: errAtual } = await supabase
    .from('pedido_itens')
    .select('*')
    .eq('id', itemId)
    .eq('user_id', userId)
    .single()
  if (errAtual) throw errAtual

  const merged = { ...atual, ...item }
  const subtotal = calcularSubtotalItem(merged)

  const { data, error } = await supabase
    .from('pedido_itens')
    .update({ ...item, subtotal })
    .eq('id', itemId)
    .eq('user_id', userId)
    .select()
    .single()
  if (error) throw error

  await recalcularTotaisPedido(userId, atual.pedido_id)
  return data as PedidoItem
}

export async function removeItemPedido(userId: string, pedidoId: string, itemId: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from('pedido_itens')
    .delete()
    .eq('id', itemId)
    .eq('pedido_id', pedidoId)
    .eq('user_id', userId)
  if (error) throw error

  await recalcularTotaisPedido(userId, pedidoId)
}

export async function recalcularTotaisPedido(userId: string, pedidoId: string): Promise<Pedido> {
  const supabase = createClient()

  const { data: itens, error: errItens } = await supabase
    .from('pedido_itens')
    .select('subtotal')
    .eq('pedido_id', pedidoId)
    .eq('user_id', userId)
  if (errItens) throw errItens

  const subtotal = (itens ?? []).reduce((s: number, i: { subtotal: number }) => s + i.subtotal, 0)

  const { data: pedido, error: errPedido } = await supabase
    .from('pedidos')
    .select('desconto_tipo, desconto_valor')
    .eq('id', pedidoId)
    .eq('user_id', userId)
    .single()
  if (errPedido) throw errPedido

  const desconto =
    pedido.desconto_tipo === 'percentual'
      ? subtotal * (pedido.desconto_valor / 100)
      : pedido.desconto_valor
  const total = subtotal - desconto

  const { data, error } = await supabase
    .from('pedidos')
    .update({ subtotal, total })
    .eq('id', pedidoId)
    .eq('user_id', userId)
    .select('*, clientes(id, nome, telefone, email, cpf_cnpj, endereco, numero, complemento, bairro, cidade, estado, cep)')
    .single()
  if (error) throw error
  return data as Pedido
}

// ============================================================
// ORÇAMENTO PÚBLICO (link de compartilhamento/aceite, sem auth)
// ============================================================

export async function getOrcamentoPublico(
  token: string
): Promise<{ pedido: Pedido; itens: PedidoItem[]; fiscalConfig: FiscalConfig | Record<string, never> } | null> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc('get_orcamento_publico', { p_token: token })
  if (error) throw error

  const row = Array.isArray(data) ? data[0] : data
  if (!row || !row.pedido) return null

  return {
    pedido: { ...row.pedido, clientes: row.cliente ?? null } as Pedido,
    itens: (row.itens ?? []) as PedidoItem[],
    fiscalConfig: (row.fiscal_config ?? {}) as FiscalConfig | Record<string, never>,
  }
}

// Nome fantasia e logo da empresa dona do orçamento (mesma fonte da pré-visualização do link).
// Retorna null se a função ainda não existe no banco: a página usa então os dados do fiscal_config.
export async function getMarcaOrcamentoPublico(token: string): Promise<{ nome?: string; logo_url?: string } | null> {
  const { data, error } = await createClient().rpc('get_orcamento_marca', { p_token: token })
  if (error || !data) return null
  return data as { nome?: string; logo_url?: string }
}

export async function aceitarOrcamentoPublico(token: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.rpc('aceitar_orcamento_por_token', { p_token: token, p_ip: '' })
  if (error) throw error
}

// Conta a abertura do link pelo cliente (aviso ao dono). Falha em silêncio: não pode atrapalhar o cliente.
export async function registrarVisualizacaoOrcamento(token: string): Promise<void> {
  await createClient().rpc('registrar_visualizacao_orcamento', { p_token: token })
}

export async function recusarOrcamentoPublico(token: string, motivo: string): Promise<void> {
  const { error } = await createClient().rpc('recusar_orcamento_por_token', { p_token: token, p_motivo: motivo })
  if (error) throw error
}

// Aceite com nome e assinatura desenhada (PNG em data URL). Cai no aceite simples se a função ainda não existir.
export async function aceitarOrcamentoAssinado(token: string, nome: string, assinatura: string | null): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.rpc('aceitar_orcamento_assinado', { p_token: token, p_ip: '', p_assinatura: assinatura, p_nome: nome })
  if (error) throw error
}

// ---- Pix do orçamento (chave estática do dono; tabela orcamento_pix_config) ----
export async function getConfigPix(userId: string): Promise<{ chave_pix: string; nome_recebedor: string; cidade: string } | null> {
  const { data, error } = await createClient().from('orcamento_pix_config').select('chave_pix, nome_recebedor, cidade').eq('user_id', userId).maybeSingle()
  if (error) return null
  return data
}

export async function salvarConfigPix(userId: string, cfg: { chave_pix: string; nome_recebedor: string; cidade: string }): Promise<void> {
  const { error } = await createClient().from('orcamento_pix_config').upsert({ user_id: userId, ...cfg, updated_at: new Date().toISOString() })
  if (error) throw error
}

// Dados de Pix do dono do orçamento, pelo token do link. Null se não configurou (ou se a função ainda não existe).
export async function getPixOrcamentoPublico(token: string): Promise<{ chave_pix: string; nome_recebedor: string; cidade: string } | null> {
  const { data, error } = await createClient().rpc('get_orcamento_pix', { p_token: token })
  if (error || !data) return null
  return data as { chave_pix: string; nome_recebedor: string; cidade: string }
}

export interface AgendaServico {
  servico_data: string | null
  servico_hora: string | null
  servico_local: string | null
  servico_obs: string | null
  responsavel_id?: string | null
  responsavel_nome?: string | null
}

export async function agendarServico(userId: string, pedidoId: string, a: AgendaServico): Promise<Pedido> {
  const { data, error } = await createClient()
    .from('pedidos')
    .update({
      servico_data: a.servico_data || null,
      servico_hora: a.servico_hora || null,
      servico_local: a.servico_local || null,
      servico_obs: a.servico_obs || null,
      responsavel_id: a.responsavel_id ?? null,
      responsavel_nome: a.responsavel_nome ?? null,
      servico_concluido_em: null,
    })
    .eq('id', pedidoId)
    .eq('user_id', userId)
    .select('*, clientes(id, nome, telefone, email, cpf_cnpj, endereco, numero, complemento, bairro, cidade, estado, cep)')
    .single()
  if (error) throw error
  return data as Pedido
}

export async function concluirServico(userId: string, pedidoId: string, concluido: boolean): Promise<void> {
  const { error } = await createClient()
    .from('pedidos')
    .update({ servico_concluido_em: concluido ? new Date().toISOString() : null })
    .eq('id', pedidoId)
    .eq('user_id', userId)
  if (error) throw error
}

// Serviços agendados (qualquer orçamento com data de serviço, não cancelado/recusado), mais próximos primeiro.
export async function getServicosAgendados(userId: string): Promise<Pedido[]> {
  const { data, error } = await createClient()
    .from('pedidos')
    .select('*, clientes(id, nome, telefone, email, cpf_cnpj, endereco, numero, complemento, bairro, cidade, estado, cep)')
    .eq('user_id', userId)
    .is('deleted_at', null)
    .not('servico_data', 'is', null)
    .neq('status', 'cancelado')
    .order('servico_data', { ascending: true })
  if (error) throw error
  return (data ?? []) as Pedido[]
}

export async function getEquipe(userId: string): Promise<EquipeMembro[]> {
  const { data, error } = await createClient().from('equipe_membros').select('*').eq('user_id', userId).eq('ativo', true).order('nome')
  if (error) throw error
  return (data ?? []) as EquipeMembro[]
}

export async function criarMembroEquipe(userId: string, nome: string, telefone = ''): Promise<EquipeMembro> {
  const { data, error } = await createClient().from('equipe_membros').insert({ user_id: userId, nome: nome.trim(), telefone }).select().single()
  if (error) throw error
  return data as EquipeMembro
}

export async function removerMembroEquipe(userId: string, id: string): Promise<void> {
  const { error } = await createClient().from('equipe_membros').update({ ativo: false }).eq('id', id).eq('user_id', userId)
  if (error) throw error
}
