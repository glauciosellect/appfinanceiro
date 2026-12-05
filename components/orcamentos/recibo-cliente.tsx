'use client'

import Link from 'next/link'
import { Receipt } from 'lucide-react'

// Atalho no orçamento: abre a tela Recibos já preenchida com o cliente e o valor deste orçamento.
export function ReciboCliente({ pedidoId, basePath }: { pedidoId: string; basePath: string }) {
  return (
    <Link href={`${basePath}/recibos?pedido=${pedidoId}`}
      className="w-full h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-semibold flex items-center justify-center gap-2 active:bg-gray-200">
      <Receipt className="h-5 w-5" />Recibo para o cliente
    </Link>
  )
}
