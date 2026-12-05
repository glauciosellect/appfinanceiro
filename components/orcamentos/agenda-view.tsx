'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { CalendarDays, CheckCircle2, Loader2, MapPin } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { concluirServico, getServicosAgendados } from '@/lib/supabase/pedidos'
import { grupoServico, ROTULO_GRUPO, type GrupoAgenda } from '@/lib/orcamento/agenda'
import { useToast } from '@/components/ui/toast'
import { sincronizarServico } from '@/lib/google/sincronizar-client'
import { GoogleAgendaCard } from '@/components/orcamentos/google-agenda-card'
import type { Pedido } from '@/types'

const ORDEM: GrupoAgenda[] = ['atrasado', 'hoje', 'proximo', 'concluido']
const COR: Record<GrupoAgenda, string> = { atrasado: 'text-red-600', hoje: 'text-emerald-700', proximo: 'text-gray-700 dark:text-gray-200', concluido: 'text-gray-400' }

export function AgendaView({ basePath }: { basePath: string }) {
  const { toast } = useToast()
  const [userId, setUserId] = useState('')
  const [lista, setLista] = useState<Pedido[]>([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => { createClient().auth.getUser().then(({ data }) => { if (data.user) setUserId(data.user.id) }) }, [])

  const carregar = useCallback(async () => {
    if (!userId) return
    try { setLista(await getServicosAgendados(userId)) }
    catch { toast('Não consegui carregar a agenda. O SQL da agenda já foi rodado?', 'error') }
    finally { setCarregando(false) }
  }, [userId, toast])
  useEffect(() => { carregar() }, [carregar])

  async function alternar(p: Pedido) {
    try { await concluirServico(userId, p.id, !p.servico_concluido_em); await carregar(); void sincronizarServico(p.id, basePath === '/orcamentos' ? '' : '/intro') }
    catch { toast('Não consegui atualizar', 'error') }
  }

  const hoje = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)
  const grupos = ORDEM.map((g) => ({ g, itens: lista.filter((p) => grupoServico(p, hoje) === g) })).filter((x) => x.itens.length)

  return (
    <div className="p-4 space-y-5 max-w-2xl mx-auto">
      <h1 className="flex items-center gap-2 text-xl font-bold"><CalendarDays className="h-6 w-6 text-emerald-600" />Agenda de serviços</h1>
      <GoogleAgendaCard volta={basePath === '/orcamentos' ? '/agenda' : '/intro/agenda'} />
      {carregando ? <Loader2 className="h-6 w-6 animate-spin mx-auto" /> : grupos.length === 0 ? (
        <p className="text-center text-gray-500 py-8">Nenhum serviço agendado. Abra um orçamento e use &quot;Agendar o serviço&quot;.</p>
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
