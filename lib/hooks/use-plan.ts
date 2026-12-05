'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { lerVerComo } from '@/lib/vitalicio/ver-como'
import { isPro, podeUsarPremium, ehEmailVitalicio, type Assinatura, type PlanoAssinatura } from '@/lib/supabase/assinatura'

interface PlanState {
  loading: boolean
  isPro: boolean
  isPremium: boolean
  plano: PlanoAssinatura | null
  assinatura: Assinatura | null
}

const INITIAL_STATE: PlanState = {
  loading: true,
  isPro: false,
  isPremium: false,
  plano: null,
  assinatura: null,
}

const ESTADO_VITALICIO: PlanState = {
  loading: false,
  isPro: true,
  isPremium: true,
  plano: 'premium',
  assinatura: null,
}

export function usePlan(): PlanState {
  const [state, setState] = useState<PlanState>(INITIAL_STATE)

  useEffect(() => {
    createClient().auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        setState({ ...INITIAL_STATE, loading: false })
        return
      }

      if (ehEmailVitalicio(data.user.email)) {
        // "Ver como PRO": mesmo app, sem os módulos PREMIUM (só no navegador).
        const ver = lerVerComo(data.user.email)
        setState(ver === 'pro' ? { ...ESTADO_VITALICIO, isPremium: false, plano: 'pro' } : ESTADO_VITALICIO)
        return
      }

      const { data: ass } = await createClient()
        .from('assinaturas')
        .select('*')
        .eq('user_id', data.user.id)
        .single()
      const assinatura = ass as Assinatura | null
      setState({
        loading: false,
        isPro: isPro(assinatura),
        isPremium: podeUsarPremium(assinatura, data.user.created_at, data.user.user_metadata?.plano_escolhido),
        plano: assinatura?.plano ?? null,
        assinatura,
      })
    })
  }, [])

  return state
}
