'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ehEmailVitalicio } from '@/lib/supabase/assinatura'
import { gravarVerComo, lerVerComo, type VerComo } from '@/lib/vitalicio/ver-como'

const OPCOES: { id: VerComo; nome: string }[] = [
  { id: 'intro', nome: 'INTRO' },
  { id: 'pro', nome: 'PRO' },
  { id: 'premium', nome: 'PREMIUM' },
]

// Seletor "ver como" — aparece só para o e-mail vitalício (dono).
export function SeletorPlano() {
  const [visivel, setVisivel] = useState(false)
  const [atual, setAtual] = useState<VerComo>('premium')

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
      const email = data.user?.email
      if (!ehEmailVitalicio(email)) return
      setAtual(lerVerComo(email) ?? 'premium')
      setVisivel(true)
    })
  }, [])

  if (!visivel) return null

  function escolher(id: VerComo) {
    gravarVerComo(id === 'premium' ? null : id)
    window.location.assign(id === 'intro' ? '/intro' : '/dashboard')
  }

  return (
    <div className="fixed bottom-3 left-3 z-50 print:hidden rounded-xl border border-amber-300 bg-white/95 dark:bg-slate-900/95 shadow-lg p-1.5 flex items-center gap-1 text-xs">
      <span className="px-2 font-semibold text-amber-700">Ver como:</span>
      {OPCOES.map((o) => (
        <button
          key={o.id}
          onClick={() => escolher(o.id)}
          className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
            atual === o.id ? 'bg-amber-500 text-white' : 'text-gray-600 hover:bg-amber-50'
          }`}
        >
          {o.nome}
        </button>
      ))}
    </div>
  )
}
