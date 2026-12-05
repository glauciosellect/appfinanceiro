'use client'

import { useMemo } from 'react'
import { novidadesPedidos } from '@/lib/orcamento/novidades'
import type { Pedido } from '@/types'

// Caixa "Novidades dos clientes": serve às três versões (INTRO, PRO e PREMIUM).
export function NovidadesClientes({ pedidos, aoAbrir }: { pedidos: Pedido[]; aoAbrir: (id: string) => void }) {
  const novidades = useMemo(() => novidadesPedidos(pedidos, new Date().getTime()), [pedidos])
  if (novidades.length === 0) return null
  return (
    <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-900 p-3 space-y-1">
      <p className="text-xs font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">Novidades dos clientes (últimos 3 dias)</p>
      {novidades.map((n) => (
        <button key={n.id} onClick={() => aoAbrir(n.id)} className="block w-full text-left text-sm text-gray-800 dark:text-gray-100">
          {n.texto}
        </button>
      ))}
    </div>
  )
}
