'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { CalendarDays, CheckCircle2, ClipboardList, Loader2, MapPin, Pencil, Plus, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { concluirServico, getPedidoComItens, getPedidos, getServicosAgendados } from '@/lib/supabase/pedidos'
import { grupoServico, ROTULO_GRUPO, type GrupoAgenda } from '@/lib/orcamento/agenda'
import { useToast } from '@/components/ui/toast'
import { sincronizarServico } from '@/lib/google/sincronizar-client'
import { AgendarServico } from '@/components/orcamentos/agendar-servico'
import { enderecoCliente, imprimirOrdemServico } from '@/components/orcamentos/ordem-servico'
import { GoogleAgendaCard } from '@/components/orcamentos/google-agenda-card'
import type { Pedido, PedidoItem } from '@/types'

const ORDEM: GrupoAgenda[] = ['atrasado', 'hoje', 'proximo', 'concluido']
const COR: Record<GrupoAgenda, string> = { atrasado: 'text-red-600', hoje: 'text-emerald-700', proximo: 'text-gray-700 dark:text-gray-200', concluido: 'text-gray-400' }

export function AgendaView({ basePath }: { basePath: string }) {
  const { toast } = useToast()
  const [userId, setUserId] = useState('')
  const [lista, setLista] = useState<Pedido[]>([])
  const [carregando, setCarregando] = useState(true)

  const pedidoParam = useSearchParams().get('pedido')
  const [painel, setPainel] = useState(false)
  const [orcamentos, setOrcamentos] = useState<Pedido[]>([])
  const [busca, setBusca] = useState('')
  const [escolhido, setEscolhido] = useState<{ pedido: Pedido; itens: PedidoItem[] } | null>(null)
  const [abrindo, setAbrindo] = useState(false)
  const base: '' | '/intro' = basePath === '/orcamentos' ? '' : '/intro'

  async function abrirPainel(pedidoId?: string) {
    setPainel(true); setEscolhido(null)
    try {
      if (pedidoId) await escolher(pedidoId)
      else setOrcamentos((await getPedidos(userId)).filter((p) => p.status !== 'cancelado'))
    } catch { toast('Não consegui abrir', 'error') }
  }
  async function escolher(id: string) {
    setAbrindo(true)
    try { const r = await getPedidoComItens(userId, id); if (r) setEscolhido(r) } finally { setAbrindo(false) }
  }
  async function osDoItem(p: Pedido) {
    try {
      const r = await getPedidoComItens(userId, p.id)
      if (r) await imprimirOrdemServico(userId, r.pedido, r.itens, { data: p.servico_data ?? '', hora: p.servico_hora ?? '', local: p.servico_local ?? enderecoCliente(p), obs: p.servico_obs ?? '', respNome: p.responsavel_nome ?? '' })
    } catch { toast('Não consegui gerar a ordem de serviço', 'error') }
  }

  useEffect(() => { createClient().auth.getUser().then(({ data }) => { if (data.user) setUserId(data.user.id) }) }, [])

  const carregar = useCallback(async () => {
    if (!userId) return
    try { setLista(await getServicosAgendados(userId)) }
    catch { toast('Não consegui carregar a agenda. O SQL da agenda já foi rodado?', 'error') }
    finally { setCarregando(false) }
  }, [userId, toast])
  useEffect(() => { carregar() }, [carregar])
  const abriuParam = useRef(false)
  useEffect(() => { if (userId && pedidoParam && !abriuParam.current) { abriuParam.current = true; queueMicrotask(() => { void abrirPainel(pedidoParam) }) } })

  async function alternar(p: Pedido) {
    try { await concluirServico(userId, p.id, !p.servico_concluido_em); await carregar(); void sincronizarServico(p.id, basePath === '/orcamentos' ? '' : '/intro') }
    catch { toast('Não consegui atualizar', 'error') }
  }

  const hoje = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)
  const grupos = ORDEM.map((g) => ({ g, itens: lista.filter((p) => grupoServico(p, hoje) === g) })).filter((x) => x.itens.length)

  return (
    <div className="p-4 space-y-5 max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-2">
        <h1 className="flex items-center gap-2 text-xl font-bold"><CalendarDays className="h-6 w-6 text-emerald-600" />Agenda de serviços</h1>
        <button onClick={() => abrirPainel()} disabled={!userId} className="h-11 px-4 rounded-2xl bg-emerald-600 text-white font-bold flex items-center gap-1 disabled:opacity-50"><Plus className="h-5 w-5" />Novo agendamento</button>
      </div>
      {painel && (
        <section className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-gray-900 p-3 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">{escolhido ? `Orçamento ${escolhido.pedido.numero_sequencial} · ${escolhido.pedido.clientes?.nome ?? 'Cliente'}` : 'Escolha o orçamento ou cliente'}</h2>
            <button onClick={() => setPainel(false)} aria-label="Fechar" className="h-9 w-9 flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-700"><X className="h-5 w-5" /></button>
          </div>
          {abrindo ? <Loader2 className="h-6 w-6 animate-spin mx-auto" /> : escolhido ? (
            <AgendarServico key={escolhido.pedido.id} base={base} pedido={escolhido.pedido} itens={escolhido.itens} userId={userId}
              aoSalvar={() => { setPainel(false); void carregar() }} />
          ) : (
            <>
              <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Digite o nome do cliente ou o número" className="h-12 w-full rounded-xl border border-gray-300 dark:border-gray-600 px-3 bg-white dark:bg-gray-800 dark:text-gray-100" />
              <ul className="max-h-72 overflow-auto space-y-1">
                {orcamentos.filter((p) => `${p.clientes?.nome ?? ''} ${p.numero_sequencial}`.toLowerCase().includes(busca.toLowerCase())).slice(0, 50).map((p) => (
                  <li key={p.id}><button onClick={() => escolher(p.id)} className="w-full text-left rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-3 py-2">
                    <span className="font-semibold">{p.clientes?.nome ?? 'Sem cliente'}</span> <span className="text-gray-400 text-sm">· {p.numero_sequencial}{p.titulo ? ` · ${p.titulo}` : ''}</span>
                  </button></li>
                ))}
                {orcamentos.length === 0 && <li className="text-sm text-gray-500 py-2">Nenhum orçamento ainda. Crie um em Orçamentos primeiro.</li>}
              </ul>
            </>
          )}
        </section>
      )}
      <GoogleAgendaCard volta={basePath === '/orcamentos' ? '/agenda' : '/intro/agenda'} />
      {carregando ? <Loader2 className="h-6 w-6 animate-spin mx-auto" /> : grupos.length === 0 ? (
        <p className="text-center text-gray-500 py-8">Nenhum serviço agendado. Toque em &quot;Novo agendamento&quot; para escolher o cliente.</p>
      ) : grupos.map(({ g, itens }) => (
        <section key={g} className="space-y-2">
          <h2 className={`text-sm font-bold uppercase tracking-wide ${COR[g]}`}>{ROTULO_GRUPO[g]} ({itens.length})</h2>
          <ul className="space-y-2">
            {itens.map((p) => (
              <li key={p.id} className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-3 flex items-start gap-3">
                <Link href={`${basePath}/${p.id}`} className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{p.clientes?.nome ?? 'Cliente'} <span className="text-gray-400 font-normal">· {p.numero_sequencial}</span></p>
                  <p className={`text-sm ${COR[g]}`}>{new Date(p.servico_data + 'T00:00:00').toLocaleDateString('pt-BR')}{p.servico_hora ? ` às ${p.servico_hora}` : ''}</p>
                  {p.responsavel_nome && <p className="text-xs text-gray-500">Responsável: {p.responsavel_nome}</p>}
                  {p.servico_local && <p className="text-xs text-gray-500 flex items-center gap-1 truncate"><MapPin className="h-3 w-3 shrink-0" />{p.servico_local}</p>}
                </Link>
                <div className="flex flex-col gap-1 shrink-0">
                  <button onClick={() => abrirPainel(p.id)} aria-label="Editar agendamento" className="h-9 w-9 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-200 flex items-center justify-center"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => osDoItem(p)} aria-label="Ordem de serviço" className="h-9 w-9 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-200 flex items-center justify-center"><ClipboardList className="h-4 w-4" /></button>
                </div>
                <button onClick={() => alternar(p)} aria-label={p.servico_concluido_em ? 'Reabrir' : 'Marcar como feito'}
                  className={`h-11 w-11 shrink-0 rounded-full flex items-center justify-center ${p.servico_concluido_em ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-400'}`}>
                  <CheckCircle2 className="h-6 w-6" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
