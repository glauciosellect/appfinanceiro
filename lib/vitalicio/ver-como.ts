// "Ver como": permite ao e-mail vitalício (dono) enxergar o app como INTRO, PRO ou
// PREMIUM. Fica só no navegador (localStorage): não grava nada no banco e não
// afeta nenhum cliente. Só tem efeito quando o e-mail é vitalício.
import { ehEmailVitalicio } from '@/lib/supabase/assinatura'

export type VerComo = 'intro' | 'pro' | 'premium'

const CHAVE = 'syncromoney-ver-como'

export function lerVerComo(email: string | null | undefined): VerComo | null {
  if (typeof window === 'undefined' || !ehEmailVitalicio(email)) return null
  const v = window.localStorage.getItem(CHAVE)
  return v === 'intro' || v === 'pro' || v === 'premium' ? v : null
}

export function gravarVerComo(plano: VerComo | null) {
  if (plano) window.localStorage.setItem(CHAVE, plano)
  else window.localStorage.removeItem(CHAVE)
}
