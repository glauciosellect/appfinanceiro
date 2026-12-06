'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { Receipt, Clock, CheckCircle2, KeyRound } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export default function NfcePage() {
  const [cscId, setCscId] = useState('')
  const [cscToken, setCscToken] = useState('')
  const [salvoId, setSalvoId] = useState<string | null>(null)
  const [empresaAtiva, setEmpresaAtiva] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null)

  useEffect(() => {
    fetch('/api/fiscal/nfce-csc').then((r) => r.json()).then((d) => {
      if (d?.ok && d.csc_id) setSalvoId(d.csc_id)
      setEmpresaAtiva(!!d?.empresa_ativa)
    }).catch(() => {})
  }, [])

  async function salvar() {
    setEnviando(true)
    setMsg(null)
    try {
      const res = await fetch('/api/fiscal/nfce-csc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csc_id: cscId, csc_token: cscToken }),
      })
      const d = await res.json()
      if (!res.ok) {
        setMsg({ tipo: 'erro', texto: d.error ?? 'Não foi possível salvar o CSC.' })
      } else {
        setSalvoId(d.csc_id)
        setMsg({ tipo: 'ok', texto: 'CSC enviado à Contora.' })
      }
    } catch {
      setMsg({ tipo: 'erro', texto: 'Falha de conexão. Tente de novo.' })
    } finally {
      setCscToken('') // o token nunca fica na tela depois do envio
      setEnviando(false)
    }
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">NFC-e (Cupom Fiscal)</h1>
        <p className="text-sm text-gray-500">Emissão de Nota Fiscal de Consumidor Eletrônica</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="h-4 w-4" /> CSC da NFC-e (código de segurança)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-gray-500">
            O CSC é gerado por você no portal da SEFAZ do seu estado (credenciamento da NFC-e). Informe o ID e o código aqui.
            O código é enviado direto à Contora e não fica salvo no Money.
          </p>
          {!empresaAtiva && (
            <p className="text-sm text-amber-600">Antes, ative o módulo fiscal em Configurações &gt; Fiscal.</p>
          )}
          {salvoId && (
            <p className="text-sm text-green-700 flex items-center gap-1">
              <CheckCircle2 className="h-4 w-4" /> CSC cadastrado (ID {salvoId}). Para trocar, informe de novo abaixo.
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
            <Input placeholder="ID (ex.: 1)" inputMode="numeric" value={cscId} onChange={(e) => setCscId(e.target.value)} autoComplete="off" />
            <Input type="password" placeholder="Código CSC" value={cscToken} onChange={(e) => setCscToken(e.target.value)} autoComplete="new-password" />
          </div>
          <Button onClick={salvar} disabled={enviando || !cscId || !cscToken || !empresaAtiva}>
            {enviando ? 'Enviando...' : 'Salvar CSC'}
          </Button>
          {msg && <p className={`text-sm ${msg.tipo === 'ok' ? 'text-green-700' : 'text-red-600'}`}>{msg.texto}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="py-12 text-center text-gray-400">
          <div className="relative inline-block mb-4">
            <Receipt className="h-12 w-12 mx-auto opacity-30" />
            <Clock className="h-6 w-6 absolute -bottom-1 -right-1 text-amber-500 bg-white rounded-full p-0.5" />
          </div>
          <p className="font-semibold text-gray-600 text-lg">Emissão em breve</p>
          <p className="text-sm text-gray-400 mt-2 max-w-md mx-auto">
            Com o CSC cadastrado, a emissão do cupom fiscal pelo PDV será liberada nas próximas etapas (plano Premium).
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
