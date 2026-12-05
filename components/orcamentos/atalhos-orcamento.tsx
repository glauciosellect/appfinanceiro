'use client'

import Link from 'next/link'

// Atalhos discretos do orçamento para as telas do menu (já abrem com este orçamento escolhido).
export function AtalhosOrcamento({ pedidoId, basePath }: { pedidoId: string; basePath: '' | '/intro' }) {
  const cls = 'text-emerald-700 dark:text-emerald-400 underline underline-offset-2'
  return (
    <p className="text-sm text-gray-500 text-center">
      Depois de fechar: <Link href={`${basePath}/agenda?pedido=${pedidoId}`} className={cls}>agendar o serviço</Link> · <Link href={`${basePath}/recibos?pedido=${pedidoId}`} className={cls}>emitir recibo</Link>
    </p>
  )
}
