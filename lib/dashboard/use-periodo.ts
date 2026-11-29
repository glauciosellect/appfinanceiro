'use client'

import { useCallback, useEffect, useState } from 'react'
import { periodoDaUrl, periodoParaUrl, type PeriodoEscolha } from './periodo'

// Período do dashboard: padrão 30 dias, lido e gravado na URL (?periodo=30 ou ?de=…&ate=…)
// para que o filtro possa ser compartilhado e sobreviva a um recarregamento.
export function usePeriodoUrl(): [PeriodoEscolha, (p: PeriodoEscolha) => void] {
  const [periodo, setPeriodo] = useState<PeriodoEscolha>({ tipo: 'preset', dias: 30 })

  useEffect(() => {
    const daUrl = periodoDaUrl(window.location.search)
    // sincroniza com a URL (sistema externo) depois da hidratação
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (daUrl) setPeriodo(daUrl)
  }, [])

  const escolher = useCallback((p: PeriodoEscolha) => {
    setPeriodo(p)
    window.history.replaceState(null, '', window.location.pathname + periodoParaUrl(p))
  }, [])

  return [periodo, escolher]
}
