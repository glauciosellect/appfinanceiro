'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { FileQuestion, Loader2, Printer } from 'lucide-react'
import { ReciboVisual } from '@/components/recibos/recibo-visual'
import { getReciboPublico, type ReciboPublico } from '@/lib/recibos/recibos'

// Página pública do recibo (sem login): confere a autenticidade, imprime e salva em PDF.
export default function ReciboClientePublicoPage() {
  const { token } = useParams<{ token: string }>()
  const imprimir = useSearchParams().get('imprimir') === '1'
  const [recibo, setRecibo] = useState<ReciboPublico | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [link] = useState(() => (typeof window === 'undefined' ? '' : window.location.origin))

  useEffect(() => {
    getReciboPublico(token).then((r) => { setRecibo(r); setCarregando(false) })
  }, [token])

  useEffect(() => {
    if (recibo && imprimir) setTimeout(() => window.print(), 600)
  }, [recibo, imprimir])

  if (carregando) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><Loader2 className="h-8 w-8 animate-spin text-emerald-600" /></div>
  if (!recibo) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-gray-50 p-6 text-center">
        <FileQuestion className="h-12 w-12 text-gray-300" />
        <p className="text-lg font-semibold text-gray-800">Recibo não encontrado</p>
        <p className="text-sm text-gray-500">Confira o link com quem enviou. Se o QR Code estiver danificado, peça outra via.</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 print:bg-white print:p-0">
      <div className="max-w-2xl mx-auto mb-3 flex justify-end print:hidden">
        <button onClick={() => window.print()} className="h-11 px-4 rounded-xl bg-emerald-600 text-white font-semibold flex items-center gap-2">
          <Printer className="h-4 w-4" />Imprimir / salvar em PDF
        </button>
      </div>
      <ReciboVisual recibo={recibo} linkVerificacao={`${link}/recibo-cliente/${token}`} />
    </div>
  )
}
