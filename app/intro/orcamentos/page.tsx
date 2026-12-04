'use client'

export const dynamic = 'force-dynamic'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, ChevronRight, FileText, Loader2, Plus, Search, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { createPedido, excluirPedido, getPedidos } from '@/lib/supabase/pedidos'
import { useToast } from '@/components/ui/toast'
import { formatCurrency, formatDate } from '@/lib/utils'
import { ROTULO_SITUACAO, situacaoOrcamento } from '@/lib/orcamento/situacao'
import type { Pedido } from '@/types'

// Orçamentos do INTRO: lista pensada para o celular (cartões grandes, um toque para abrir,
// botão "Novo orçamento" sempre à mão no rodapé).

type Filtro = 'todos' | 'abertos' | 'aceitos' | 'concluidos'

const FILTROS: { id: Filtro; rotulo: string }[] = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'abertos', rotulo: 'Em aberto' },
  { id: 'aceitos', rotulo: 'Aceitos' },
  { id: 'concluidos', rotulo: 'Concluídos' },
]

function situacao(p: Pedido): { texto: string; classe: string } {
  return ROTULO_SITUACAO[situacaoOrcamento(p)]
}

export default function IntroOrcamentosPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [userId, setUserId] = useState('')
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [carregando, setCarregando] = useState(true)
  const [criando, setCriando] = useState(false)
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [busca, setBusca] = useState('')

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => { if (data.user) setUserId(data.user.id) })
  }, [])

  const carregar = useCallback(async () => {
    if (!userId) return
    setCarregando(true)
    try {
      setPedidos(await getPedidos(userId))
    } catch {
      toast('Não consegui carregar os orçamentos', 'error')
    } finally {
      setCarregando(false)
    }
  }, [userId, toast])

  useEffect(() => { carregar() }, [carregar])

  async function novo() {
    if (!userId || criando) return
    setCriando(true)
    try {
      const p = await createPedido(userId, { validade_dias: 15 })
      router.push(`/intro/orcamentos/${p.id}`)
    } catch {
      toast('Não consegui criar o orçamento', 'error')
      setCriando(false)
    }
  }

  async function excluir(p: Pedido) {
    if (!confirm(`Excluir o orçamento ${p.numero_sequencial}${p.clientes?.nome ? ' de ' + p.clientes.nome : ''}?`)) return
    try {
      await excluirPedido(userId, p.id)
      toast('Orçamento excluído', 'success')
      carregar()
    } catch {
      toast('Não consegui excluir', 'error')
    }
  }

  const lista = useMemo(() => {
    const b = busca.trim().toLowerCase()
    return pedidos.filter((p) => {
      if (filtro === 'abertos' && ['concluido', 'cancelado', 'aceito', 'recusado', 'vencido'].includes(situacaoOrcamento(p))) return false
      if (filtro === 'aceitos' && !(p.aceito_em && p.status !== 'concluido' && p.status !== 'cancelado')) return false
      if (filtro === 'concluidos' && p.status !== 'concluido') return false
      if (!b) return true
      return p.numero_sequencial.toLowerCase().includes(b)
        || (p.clientes?.nome ?? '').toLowerCase().includes(b)
        || (p.titulo ?? '').toLowerCase().includes(b)
    })
  }, [pedidos, filtro, busca])

  // Aviso ao dono: o que os clientes fizeram nos últimos 3 dias (aceitou, recusou, abriu o link)
  const novidades = useMemo(() => {
    const limite = new Date().getTime() - 3 * 24 * 3600 * 1000
    const itens: { id: string; quando: number; texto: string }[] = []
    for (const p of pedidos) {
      if (p.status === 'cancelado') continue
      const nome = p.clientes?.nome ?? 'Cliente'
      const aceito = p.aceito_em ? Date.parse(p.aceito_em) : 0
      const recusado = p.recusado_em ? Date.parse(p.recusado_em) : 0
      const visto = p.visto_em ? Date.parse(p.visto_em) : 0
      if (aceito > limite) itens.push({ id: p.id, quando: aceito, texto: `✅ ${nome} aceitou o orçamento Nº ${p.numero_sequencial}` })
      else if (recusado > limite) itens.push({ id: p.id, quando: recusado, texto: `❌ ${nome} recusou o orçamento Nº ${p.numero_sequencial}${p.recusa_motivo ? `: “${p.recusa_motivo}”` : ''}` })
      else if (visto > limite && !aceito && !recusado) itens.push({ id: p.id, quando: visto, texto: `👀 ${nome} abriu o orçamento Nº ${p.numero_sequencial}` })
    }
    return itens.sort((a, b) => b.quando - a.quando).slice(0, 5)
  }, [pedidos])

  // Resumo do mês (relatório simples): quanto foi orçado, quanto o cliente aceitou e quanto ficou em aberto.
  const resumoMes = useMemo(() => {
    const agora = new Date()
    let orcado = 0, aceito = 0, aberto = 0, qtd = 0
    for (const p of pedidos) {
      const d = new Date(p.created_at)
      if (d.getMonth() !== agora.getMonth() || d.getFullYear() !== agora.getFullYear()) continue
      if (p.status === 'cancelado') continue
      qtd += 1
      orcado += p.total
      const sit = situacaoOrcamento(p)
      if (sit === 'aceito' || sit === 'concluido') aceito += p.total
      else if (sit !== 'recusado' && sit !== 'vencido') aberto += p.total
    }
    return { orcado, aceito, aberto, qtd }
  }, [pedidos])

  return (
    <div className="max-w-2xl mx-auto pb-28">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Orçamentos</h1>
        <p className="text-sm text-gray-500">Monte, envie pelo WhatsApp e veja quando o cliente aceita.</p>
      </div>

      {novidades.length > 0 && (
        <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-900 p-3 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">Novidades dos clientes (últimos 3 dias)</p>
          {novidades.map((n) => (
            <button key={n.id} onClick={() => router.push(`/intro/orcamentos/${n.id}`)} className="block w-full text-left text-sm text-gray-800 dark:text-gray-100">
              {n.texto}
            </button>
          ))}
        </div>
      )}

      {resumoMes.qtd > 0 && (
        <div className="grid grid-cols-3 gap-2 mb-4 text-center">
          {[
            ['Orçado no mês', resumoMes.orcado, 'text-gray-900'],
            ['Aceito', resumoMes.aceito, 'text-emerald-700'],
            ['Em aberto', resumoMes.aberto, 'text-amber-700'],
          ].map(([rotulo, valor, cor]) => (
            <div key={rotulo as string} className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 py-3 px-1">
              <p className="text-[11px] text-gray-500">{rotulo as string}</p>
              <p className={`text-sm font-bold ${cor as string}`}>{formatCurrency(valor as number)}</p>
            </div>
          ))}
        </div>
      )}

      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por cliente ou número"
          className="w-full h-12 pl-10 pr-3 rounded-xl border border-gray-200 bg-white text-base focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 mb-3 -mx-1 px-1">
        {FILTROS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFiltro(f.id)}
            className={`shrink-0 h-10 px-4 rounded-full text-sm font-medium border transition-colors ${
              filtro === f.id
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-white border-gray-200 text-gray-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200'
            }`}
          >
            {f.rotulo}
          </button>
        ))}
      </div>

      {carregando ? (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />Carregando...
        </div>
      ) : lista.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <FileText className="h-12 w-12 mx-auto mb-3 text-gray-300" />
          <p className="font-medium">{pedidos.length === 0 ? 'Você ainda não fez nenhum orçamento.' : 'Nada encontrado.'}</p>
          {pedidos.length === 0 && <p className="text-sm mt-1">Toque em “Novo orçamento” para começar.</p>}
        </div>
      ) : (
        <ul className="space-y-3">
          {lista.map((p) => {
            const s = situacao(p)
            return (
              <li key={p.id} className="relative">
                <button
                  onClick={() => router.push(`/intro/orcamentos/${p.id}`)}
                  className="w-full text-left bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-4 pr-12 shadow-sm active:bg-gray-50 dark:active:bg-gray-700"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold text-gray-500">Nº {p.numero_sequencial}</span>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${s.classe}`}>
                      {p.aceito_em && p.status !== 'concluido' && p.status !== 'cancelado' && <CheckCircle2 className="h-3 w-3" />}
                      {s.texto}
                    </span>
                  </div>
                  <p className="text-base font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {p.clientes?.nome ?? 'Sem cliente'}
                  </p>
                  {p.titulo && <p className="text-sm text-gray-500 truncate">{p.titulo}</p>}
                  <div className="flex items-end justify-between mt-2">
                    <span className="text-xs text-gray-400">{formatDate(p.data_pedido)}</span>
                    <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">{formatCurrency(p.total)}</span>
                  </div>
                  <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-300" />
                </button>
                <button
                  onClick={() => excluir(p)}
                  aria-label="Excluir orçamento"
                  className="absolute right-2 top-2 h-8 w-8 flex items-center justify-center rounded-lg text-gray-300 hover:text-red-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <div className="fixed bottom-0 inset-x-0 lg:left-64 z-30 p-4 bg-gradient-to-t from-gray-50 via-gray-50 to-transparent dark:from-slate-950 dark:via-slate-950 pointer-events-none">
        <button
          onClick={novo}
          disabled={criando || !userId}
          className="pointer-events-auto flex w-full max-w-2xl mx-auto items-center justify-center gap-2 h-14 rounded-2xl bg-emerald-600 text-white text-base font-bold shadow-lg active:bg-emerald-700 disabled:opacity-60"
        >
          {criando ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
          Novo orçamento
        </button>
      </div>
    </div>
  )
}
