'use client'

import { createContext, useContext } from 'react'
import { AlertTriangle } from 'lucide-react'
import { emCarencia, ultimoDiaCarencia, type Assinatura } from '@/lib/supabase/assinatura'

// Os guards (SubscriptionGuard e IntroGuard) já carregam a assinatura;
// este contexto repassa para a faixa sem nova consulta ao banco.
const AssinaturaContext = createContext<Assinatura | null>(null)

export function AssinaturaProvider({ assinatura, children }: { assinatura: Assinatura | null; children: React.ReactNode }) {
  return <AssinaturaContext.Provider value={assinatura}>{children}</AssinaturaContext.Provider>
}

function formatarData(iso: string): string {
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a}`
}

// Faixa exibida durante a carência de um pagamento em atraso (vale para Intro, Pro e Premium).
export function AvisoPagamento() {
  const assinatura = useContext(AssinaturaContext)
  if (!emCarencia(assinatura)) return null

  const ultimoDia = ultimoDiaCarencia(assinatura)!
  const vencimento = assinatura?.vencido_desde ? formatarData(assinatura.vencido_desde) : null
  const link = assinatura?.link_pagamento

  return (
    <div
      role="alert"
      className="print:hidden flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 bg-amber-50 dark:bg-amber-950/60 border-b border-amber-300 dark:border-amber-800 px-4 py-2.5 text-sm text-amber-900 dark:text-amber-100"
    >
      <div className="flex items-start gap-2 flex-1 min-w-0">
        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
        <p>
          <strong>Pagamento em atraso.</strong>{' '}
          {vencimento ? `Sua mensalidade venceu em ${vencimento}. ` : 'Sua mensalidade está vencida. '}
          Pague até <strong>{formatarData(ultimoDia)}</strong> para não ter o acesso bloqueado.
        </p>
      </div>
      {link && (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 text-center bg-amber-600 hover:bg-amber-700 text-white font-semibold px-4 py-1.5 rounded-lg transition-colors"
        >
          Pagar agora
        </a>
      )}
    </div>
  )
}
