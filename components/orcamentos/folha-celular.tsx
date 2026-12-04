'use client'

import { useEffect } from 'react'
import { X } from 'lucide-react'

// Folha que sobe de baixo da tela (padrão de celular): ocupa a largura toda, rola por dentro
// e respeita a barra do aparelho. Fecha tocando fora ou no X.
export function FolhaCelular({ aberta, titulo, onFechar, children }: {
  aberta: boolean
  titulo: string
  onFechar: () => void
  children: React.ReactNode
}) {
  useEffect(() => {
    if (!aberta) return
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = anterior }
  }, [aberta])

  if (!aberta) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={titulo}>
      <button aria-label="Fechar" className="absolute inset-0 bg-black/50" onClick={onFechar} />
      <div className="relative w-full sm:max-w-lg max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-gray-900 shadow-2xl">
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">{titulo}</h2>
          <button onClick={onFechar} aria-label="Fechar" className="h-10 w-10 flex items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </div>
  )
}
