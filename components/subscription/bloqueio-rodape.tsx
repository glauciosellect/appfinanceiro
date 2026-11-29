'use client'

import { useRouter } from 'next/navigation'
import { LogOut, LifeBuoy } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export const EMAIL_SUPORTE = 'glaucio.sellect@gmail.com'

// Rodapé comum das telas "Acesso bloqueado": mostra em qual conta o usuário está,
// permite sair/trocar de conta e dá um caminho para falar com o suporte.
export function BloqueioRodape({ email }: { email?: string | null }) {
  const router = useRouter()

  async function sair() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.replace('/login')
  }

  return (
    <div className="mt-5 space-y-1 border-t border-white/10 pt-4">
      {email && (
        <p className="text-xs text-slate-400">
          Conectado como <strong className="text-slate-200 break-all">{email}</strong>
        </p>
      )}
      <button
        onClick={sair}
        className="w-full text-slate-400 hover:text-white text-sm transition-colors py-2 flex items-center justify-center gap-2"
      >
        <LogOut className="h-4 w-4" />
        Sair e usar outra conta
      </button>
      <a
        href={`mailto:${EMAIL_SUPORTE}?subject=${encodeURIComponent('SyncroMoney - acesso bloqueado')}`}
        className="w-full text-slate-400 hover:text-white text-xs transition-colors py-1 flex items-center justify-center gap-2"
      >
        <LifeBuoy className="h-3.5 w-3.5" />
        Precisa de ajuda? Fale com o suporte
      </a>
    </div>
  )
}
