'use client'

import { useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { Check, Copy } from 'lucide-react'
import { pixDoOrcamento, type ConfigPix } from '@/lib/orcamento/pix'
import { formatCurrency } from '@/lib/utils'

// Bloco da página pública do orçamento: QR Code e "copia e cola" do Pix com o valor total.
export function PagarPix({ cfg, valor, numero }: { cfg: ConfigPix | null; valor: number; numero: string }) {
  const codigo = useMemo(() => pixDoOrcamento(cfg, valor, numero), [cfg, valor, numero])
  const [qr, setQr] = useState('')
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    if (!codigo) return
    QRCode.toDataURL(codigo, { margin: 1, width: 220 }).then(setQr).catch(() => setQr(''))
  }, [codigo])

  if (!codigo) return null

  async function copiar() {
    try { await navigator.clipboard.writeText(codigo!); setCopiado(true); setTimeout(() => setCopiado(false), 2500) } catch { /* sem permissão */ }
  }

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-3 text-center">
      <p className="text-sm font-bold text-emerald-900">Pagar por Pix ({formatCurrency(valor)})</p>
      {qr && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={qr} alt="QR Code Pix" className="mx-auto h-44 w-44 rounded-lg bg-white p-2" />
      )}
      <button onClick={copiar} className="w-full py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold flex items-center justify-center gap-2">
        {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copiado ? 'Código copiado' : 'Copiar código Pix (copia e cola)'}
      </button>
      <p className="text-xs text-emerald-800">Confira o valor e o nome do recebedor no app do seu banco antes de pagar.</p>
    </div>
  )
}
