'use client'

import { useEffect, useRef, useState } from 'react'
import { FileText, Loader2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

type Status = 'emitindo' | 'pendente' | 'processando' | 'autorizada' | 'rejeitada' | 'cancelada' | null

interface Props {
  vendaId: string
  statusInicial: string | null
  erroInicial?: string | null
  /** Emite sozinho ao abrir (fechamento da venda no PDV Premium). */
  autoEmitir?: boolean
  /** Versão curta, para a lista de vendas. */
  compacto?: boolean
}

// Cupom fiscal (NFC-e) de uma venda do PDV Premium: emite, mostra o andamento,
// permite reenviar se falhou e abre o DANFCE quando autorizado.
export function NfceVenda({ vendaId, statusInicial, erroInicial = null, autoEmitir = false, compacto = false }: Props) {
  const [status, setStatus] = useState<Status>((statusInicial as Status) ?? null)
  const [erro, setErro] = useState<string | null>(erroInicial)
  const [enviando, setEnviando] = useState(false)
  const jaDisparou = useRef(false)

  async function emitir() {
    setEnviando(true)
    setErro(null)
    try {
      const res = await fetch('/api/fiscal/emitir-nfce', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ venda_id: vendaId }),
      })
      const d = await res.json().catch(() => ({}))
      if (d.status) setStatus(d.status as Status)
      else if (!res.ok) setStatus('pendente')
      setErro(res.ok ? null : (d.error ?? 'Não foi possível emitir o cupom.'))
    } catch {
      setStatus('pendente')
      setErro('Sem conexão com o servidor. Tente de novo.')
    } finally {
      setEnviando(false)
    }
  }

  useEffect(() => {
    if (autoEmitir && !jaDisparou.current) {
      jaDisparou.current = true
      emitir()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function cancelarCupom() {
    const motivo = prompt('Cancelar o cupom fiscal. Informe o motivo (mínimo 15 caracteres):')
    if (!motivo) return
    setEnviando(true)
    try {
      const res = await fetch('/api/fiscal/cancelar-nfce', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ venda_id: vendaId, motivo }),
      })
      const d = await res.json().catch(() => ({}))
      if (d.status === 'cancelada') { setStatus('cancelada'); setErro(null) }
      else alert(d.error ?? 'Não foi possível cancelar o cupom.')
    } catch {
      alert('Sem conexão com o servidor. Tente de novo.')
    } finally {
      setEnviando(false)
    }
  }

  const abrirCupom = () => window.open(`/api/fiscal/artefato?tipo=nfce&id=${vendaId}&formato=pdf`, '_blank')

  if (enviando) {
    return <span className="inline-flex items-center gap-1 text-xs text-gray-500"><Loader2 className="h-3.5 w-3.5 animate-spin" />Emitindo cupom fiscal…</span>
  }

  if (status === 'autorizada') {
    return (
      <span className="inline-flex gap-1">
        <Button size="sm" variant="outline" className="text-emerald-700" onClick={abrirCupom}>
          <FileText className="h-3.5 w-3.5 mr-1" />{compacto ? 'Cupom' : 'Cupom fiscal autorizado · abrir DANFCE'}
        </Button>
        {compacto && <Button size="sm" variant="outline" className="text-red-600" onClick={cancelarCupom}>Cancelar cupom</Button>}
      </span>
    )
  }

  if (status === 'cancelada') {
    return <span className="text-xs text-gray-500">Cupom fiscal cancelado.</span>
  }

  if (status === 'processando') {
    return (
      <span className="inline-flex flex-wrap items-center gap-2 text-xs text-amber-700">
        Cupom em processamento na SEFAZ.
        <Button size="sm" variant="outline" onClick={emitir}><RefreshCw className="h-3.5 w-3.5 mr-1" />Consultar</Button>
      </span>
    )
  }

  if (status === 'pendente' || status === 'rejeitada') {
    return (
      <div className={compacto ? 'flex items-center gap-2' : 'rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-left text-xs text-red-700 space-y-2'}>
        {!compacto && <p>Cupom fiscal pendente{erro ? `: ${erro}` : '.'} A venda está salva; você pode reenviar.</p>}
        <Button size="sm" variant="outline" className="text-red-700" title={erro ?? undefined} onClick={emitir}>
          <RefreshCw className="h-3.5 w-3.5 mr-1" />{compacto ? 'Reenviar cupom' : 'Reenviar cupom fiscal'}
        </Button>
      </div>
    )
  }

  return (
    <Button size="sm" variant="outline" onClick={emitir}>
      <FileText className="h-3.5 w-3.5 mr-1" />Emitir cupom fiscal
    </Button>
  )
}
