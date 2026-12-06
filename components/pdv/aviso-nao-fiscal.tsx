'use client'

import { useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { createClient } from '@/lib/supabase/client'
import { AVISO_PDV_COMPLETO, AVISO_PDV_CURTO, CHAVE_CIENCIA_PDV, VERSAO_AVISO_PDV } from '@/lib/pdv/aviso'

/** Faixa fixa e visível em toda tela do PDV sem NFC-e (Intro e Pro). */
export function FaixaNaoFiscal() {
  return (
    <div role="note" className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs sm:text-sm text-amber-900">
      <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
      <span><strong>Sem valor fiscal.</strong> {AVISO_PDV_CURTO}</span>
    </div>
  )
}

interface Ciencia { versao: number; em: string }

/** Pede a ciência do aviso na primeira abertura e guarda data e hora no cadastro do usuário. */
export function CienciaNaoFiscal() {
  const [aberto, setAberto] = useState(false)
  const [marcado, setMarcado] = useState(false)
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
      const c = data.user?.user_metadata?.[CHAVE_CIENCIA_PDV] as Ciencia | undefined
      if (data.user && !(c && c.versao >= VERSAO_AVISO_PDV)) setAberto(true)
    })
  }, [])

  async function confirmar() {
    setSalvando(true)
    const ciencia: Ciencia = { versao: VERSAO_AVISO_PDV, em: new Date().toISOString() }
    const { error } = await createClient().auth.updateUser({ data: { [CHAVE_CIENCIA_PDV]: ciencia } })
    setSalvando(false)
    if (!error) setAberto(false)
  }

  return (
    <Dialog open={aberto} onOpenChange={() => { /* só fecha com a ciência */ }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            Este PDV não é fiscal
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-gray-700">{AVISO_PDV_COMPLETO}</p>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={marcado} onChange={(e) => setMarcado(e.target.checked)} />
          <span>Li e entendi que este PDV não emite documento fiscal nem faz contabilidade.</span>
        </label>
        <Button onClick={confirmar} disabled={!marcado || salvando}>Continuar</Button>
      </DialogContent>
    </Dialog>
  )
}
