'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Check, MessageCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { getPedidoComItens } from '@/lib/supabase/pedidos'
import type { Pedido, PedidoItem } from '@/types'

// Lista de compras: os materiais do orçamento, para marcar no balcão e mandar pelo WhatsApp.
export function ListaCompras({ basePath }: { basePath: string }) {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string
  const [pedido, setPedido] = useState<Pedido | null>(null)
  const [itens, setItens] = useState<PedidoItem[]>([])
  const [marcados, setMarcados] = useState<Set<string>>(new Set())
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    let vivo = true
    ;(async () => {
      const { data } = await createClient().auth.getUser()
      if (!data.user) return
      const r = await getPedidoComItens(data.user.id, id).catch(() => null)
      if (vivo && r) { setPedido(r.pedido); setItens(r.itens.filter((i) => i.tipo === 'produto')) }
      if (vivo) setCarregando(false)
    })()
    return () => { vivo = false }
  }, [id])

  function alternar(itemId: string) {
    setMarcados((m) => { const n = new Set(m); if (n.has(itemId)) n.delete(itemId); else n.add(itemId); return n })
  }

  const texto = `Lista de compras${pedido ? ` — orçamento ${pedido.numero_sequencial}` : ''}\n` +
    itens.filter((i) => !marcados.has(i.id)).map((i) => `• ${i.quantidade}x ${i.nome_item}`).join('\n')

  return (
    <div className="max-w-2xl mx-auto pb-28">
      <div className="flex items-center gap-2 mb-4">
        <button onClick={() => router.push(`${basePath}/${id}`)} aria-label="Voltar" className="h-11 w-11 flex items-center justify-center rounded-full hover:bg-gray-100">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Lista de compras</h1>
      </div>
      {carregando ? <p className="text-center text-gray-500 py-8">Carregando…</p> : itens.length === 0 ? (
        <p className="text-center text-gray-500 py-8">Este orçamento não tem materiais.</p>
      ) : (
        <>
          <p className="text-sm text-gray-500 mb-3">Toque para marcar o que já comprou.</p>
          <ul className="space-y-2">
            {itens.map((i) => {
              const ok = marcados.has(i.id)
              return (
                <li key={i.id}>
                  <button onClick={() => alternar(i.id)} className="w-full min-h-14 flex items-center gap-3 rounded-2xl border border-gray-100 bg-white dark:bg-gray-800 px-4 text-left active:bg-gray-50">
                    <span className={`h-7 w-7 shrink-0 rounded-full border-2 flex items-center justify-center ${ok ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-gray-300'}`}>
                      {ok && <Check className="h-4 w-4" />}
                    </span>
                    <span className={`flex-1 font-medium ${ok ? 'line-through text-gray-400' : 'text-gray-900 dark:text-gray-100'}`}>{i.nome_item}</span>
                    <span className="font-bold text-gray-700 dark:text-gray-200">{i.quantidade}x</span>
                  </button>
                </li>
              )
            })}
          </ul>
          <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer"
            className="mt-5 w-full h-14 rounded-2xl bg-emerald-600 text-white font-bold flex items-center justify-center gap-2">
            <MessageCircle className="h-5 w-5" />Mandar pelo WhatsApp
          </a>
        </>
      )}
    </div>
  )
}
