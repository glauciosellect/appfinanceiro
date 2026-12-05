import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { apagarEvento, atualizarEvento, criarEvento, lerConexao, tokenValido } from '@/lib/google/agenda'
import { montarEvento } from '@/lib/google/evento'

const BASES = ['', '/intro']
const LIMITE_TODOS = 100

interface PedidoSync {
  id: string
  numero_sequencial: string
  titulo: string | null
  status: string
  deleted_at: string | null
  servico_data: string | null
  servico_hora: string | null
  servico_local: string | null
  servico_obs: string | null
  servico_concluido_em: string | null
  responsavel_nome: string | null
  google_event_id: string | null
  clientes: { nome: string; telefone: string | null } | null
}

// Cria, atualiza ou remove o evento do Google Agenda de um serviço (ou de todos, em lote).
// O navegador manda só o ID do orçamento; os tokens e a conversa com o Google ficam aqui no servidor.
export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const corpo = await req.json().catch(() => ({})) as { pedidoId?: string; todos?: boolean; base?: string }
  const base = BASES.includes(corpo.base ?? '') ? corpo.base ?? '' : ''
  if (!corpo.todos && !corpo.pedidoId) return NextResponse.json({ error: 'Informe o orçamento.' }, { status: 400 })

  const admin = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
  const conexao = await lerConexao(admin, user.id).catch(() => null)
  if (!conexao) return NextResponse.json({ sincronizado: false, motivo: 'nao_conectado' })
  const token = await tokenValido(admin, user.id, conexao)
  if (!token) return NextResponse.json({ sincronizado: false, motivo: 'reconectar' })

  const colunas = 'id, numero_sequencial, titulo, status, deleted_at, servico_data, servico_hora, servico_local, servico_obs, servico_concluido_em, responsavel_nome, google_event_id, clientes(nome, telefone)'
  let consulta = supabase.from('pedidos').select(colunas).eq('user_id', user.id)
  consulta = corpo.todos
    ? consulta.not('servico_data', 'is', null).is('deleted_at', null).neq('status', 'cancelado').order('servico_data').limit(LIMITE_TODOS)
    : consulta.eq('id', corpo.pedidoId!)
  const { data, error } = await consulta
  if (error) return NextResponse.json({ error: 'Não consegui ler os serviços.' }, { status: 500 })
  const pedidos = (data ?? []) as unknown as PedidoSync[]

  let ok = 0
  let falhas = 0
  for (const p of pedidos) {
    const remover = !p.servico_data || p.deleted_at || p.status === 'cancelado'
    let eventId = p.google_event_id
    let sucesso = true

    if (remover) {
      if (eventId) {
        sucesso = await apagarEvento(token, conexao.calendar_id, eventId)
        if (sucesso) eventId = null
      }
    } else {
      const ev = montarEvento({
        numero_sequencial: p.numero_sequencial, titulo: p.titulo, cliente_nome: p.clientes?.nome, cliente_telefone: p.clientes?.telefone,
        servico_data: p.servico_data!, servico_hora: p.servico_hora, servico_local: p.servico_local, servico_obs: p.servico_obs,
        responsavel_nome: p.responsavel_nome, concluido: Boolean(p.servico_concluido_em), link: `${req.nextUrl.origin}${base}/orcamentos/${p.id}`,
      })
      if (eventId) {
        const r = await atualizarEvento(token, conexao.calendar_id, eventId, ev)
        if (r === 'inexistente') eventId = null
        else sucesso = r === true
      }
      if (!eventId && sucesso) {
        eventId = await criarEvento(token, conexao.calendar_id, ev)
        sucesso = Boolean(eventId)
      }
    }

    if (sucesso && eventId !== p.google_event_id) {
      await supabase.from('pedidos').update({ google_event_id: eventId }).eq('id', p.id).eq('user_id', user.id)
    }
    if (sucesso) ok++; else falhas++
  }
  return NextResponse.json({ sincronizado: falhas === 0, total: pedidos.length, ok, falhas })
}
