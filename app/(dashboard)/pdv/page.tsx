'use client'

export const dynamic = 'force-dynamic'

import { PdvTela } from '@/components/pdv/pdv-tela'
import { usePlan } from '@/lib/hooks/use-plan'

// Mesmo PDV do plano Intro (venda com baixa automática de estoque, pagamento misto, venda em
// espera, comprovante). Pro: PDV de controle, sem nenhum dado fiscal e com o aviso "não fiscal".
// Premium: o fechamento da venda emite a NFC-e (cupom fiscal) pela Contora.
export default function PdvPage() {
  const { loading, isPremium } = usePlan()
  if (loading) return <p className="text-sm text-gray-500">Carregando...</p>
  return <PdvTela rotas={{ menu: '/dashboard', caixa: '/caixa', configuracoes: '/configuracoes', usarPerfilEmpresa: true, fiscal: isPremium }} />
}
