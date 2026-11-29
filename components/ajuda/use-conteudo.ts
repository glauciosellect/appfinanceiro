'use client'

import { useMemo } from 'react'
import { usePlan } from '@/lib/hooks/use-plan'
import { ajudaDaVersao, type VersaoAjuda } from '@/lib/ajuda/menu'
import { roteirosDa } from '@/lib/ajuda/conteudo'

/** Conteúdo de ajuda da versão atual (Intro, ou PRO/PREMIUM; itens PREMIUM só para quem tem o plano). */
export function useConteudoAjuda(versao: VersaoAjuda) {
  const { isPremium } = usePlan()
  const premium = versao === 'padrao' && isPremium
  return useMemo(
    () => ({ ajudas: ajudaDaVersao(versao, premium), roteiros: roteirosDa(versao, premium) }),
    [versao, premium]
  )
}

export const normalizar = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
