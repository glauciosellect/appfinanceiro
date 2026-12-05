'use client'

import { useCallback, useEffect, useState } from 'react'
import { CalendarCheck, Loader2, Unplug } from 'lucide-react'
import { useToast } from '@/components/ui/toast'
import { sincronizarTodos } from '@/lib/google/sincronizar-client'

interface Status { configurado: boolean; conectado: boolean; email?: string; precisaReconectar?: boolean }

// Status e conexão do Google Agenda. Nenhum token chega ao navegador: tudo passa pelas rotas do servidor.
export function GoogleAgendaCard({ volta }: { volta: '/agenda' | '/intro/agenda' }) {
  const { toast } = useToast()
  const [status, setStatus] = useState<Status | null>(null)
  const [ocupado, setOcupado] = useState(false)

  const carregar = useCallback(() => {
    fetch('/api/google-agenda/status').then((r) => r.json()).then(setStatus).catch(() => setStatus(null))
  }, [])
  useEffect(() => { carregar() }, [carregar])

  useEffect(() => {
    const g = new URLSearchParams(window.location.search).get('google')
    if (g === 'sucesso') toast('Google Agenda conectado', 'success')
    else if (g === 'erro') toast('Não consegui conectar o Google Agenda', 'error')
    else if (g === 'nao_configurado') toast('A conexão com o Google ainda não foi configurada', 'error')
    if (g) window.history.replaceState(null, '', window.location.pathname)
  }, [toast])

  async function desconectar() {
    if (!confirm('Desconectar o Google Agenda? Os eventos já criados continuam no seu Google Agenda.')) return
    setOcupado(true)
    try {
      await fetch('/api/google-agenda/desconectar', { method: 'POST' })
      carregar()
    } finally { setOcupado(false) }
  }

  async function enviarTodos() {
    setOcupado(true)
    try {
      const r = await sincronizarTodos(volta === '/agenda' ? '' : '/intro')
      if (r.motivo === 'reconectar') toast('Reconecte o Google Agenda para sincronizar.', 'info')
      else if (r.sincronizado) toast(`${r.ok ?? 0} serviço(s) enviados ao Google Agenda`, 'success')
      else toast(`Enviei ${r.ok ?? 0}, mas ${r.falhas ?? 0} falharam. Tente de novo.`, 'error')
    } finally { setOcupado(false) }
  }

  if (!status) return null
  const caixa = 'rounded-2xl border p-3 flex items-center gap-3 text-sm'
  if (!status.configurado) {
    return <div className={`${caixa} border-gray-200 bg-gray-50 text-gray-600`}><CalendarCheck className="h-5 w-5 shrink-0" />Google Agenda: a conexão ainda não foi ativada neste sistema.</div>
  }
  if (!status.conectado || status.precisaReconectar) {
    return (
      <div className={`${caixa} border-emerald-200 bg-emerald-50 text-emerald-900`}>
        <CalendarCheck className="h-5 w-5 shrink-0" />
        <span className="flex-1">{status.precisaReconectar ? 'A conexão com o Google Agenda expirou. Reconecte para continuar sincronizando.' : 'Conecte o Google Agenda para seus serviços aparecerem lá automaticamente.'}</span>
        <a href={`/api/google-agenda/conectar?volta=${volta}`} className="h-10 px-4 rounded-xl bg-emerald-600 text-white font-semibold flex items-center shrink-0">{status.precisaReconectar ? 'Reconectar' : 'Conectar'}</a>
      </div>
    )
  }
  return (
    <div className={`${caixa} border-emerald-200 bg-emerald-50 text-emerald-900`}>
      <CalendarCheck className="h-5 w-5 shrink-0" />
      <span className="flex-1 min-w-0 truncate">Google Agenda conectado: <b>{status.email}</b></span>
      <button onClick={enviarTodos} disabled={ocupado} className="h-9 px-3 rounded-lg bg-emerald-600 text-white font-semibold shrink-0">Enviar agendados</button>
      <button onClick={desconectar} disabled={ocupado} className="h-9 px-3 rounded-lg text-red-700 font-semibold flex items-center gap-1 shrink-0">
        {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : <Unplug className="h-4 w-4" />}Desconectar
      </button>
    </div>
  )
}
