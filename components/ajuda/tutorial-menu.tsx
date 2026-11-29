'use client'

import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { HelpCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { AjudaMenu } from '@/lib/ajuda/menu'

export const CHAVE_TUTORIAL = 'syncromoney.tutorial'
const EVENTO_TUTORIAL = 'syncromoney:tutorial-mudou'

function gravarTutorial(ativo: boolean) {
  try {
    localStorage.setItem(CHAVE_TUTORIAL, ativo ? '1' : '0')
  } catch { /* sem localStorage: vale só até recarregar */ }
  window.dispatchEvent(new Event(EVENTO_TUTORIAL))
}

/** Lê o "Ativar tutorial" do menu lateral e acompanha mudanças (inclusive em outras abas). */
export function useTutorialAtivo(): boolean {
  const [ativo, setAtivo] = useState(false)
  useEffect(() => {
    const ler = () => {
      try { setAtivo(localStorage.getItem(CHAVE_TUTORIAL) === '1') } catch { /* começa desligado */ }
    }
    ler()
    window.addEventListener(EVENTO_TUTORIAL, ler)
    window.addEventListener('storage', ler)
    return () => {
      window.removeEventListener(EVENTO_TUTORIAL, ler)
      window.removeEventListener('storage', ler)
    }
  }, [])
  return ativo
}

interface Dica { href: string; top: number; left: number; fixada: boolean }

/**
 * Tutorial do menu lateral (igual ao do SyncroLex): caixinha "Ativar tutorial", ícone (?) ao lado
 * de cada item e balão com "O que é", "O que faz" e "Dica".
 *
 *   const t = useTutorialMenu(AJUDAS)
 *   {t.toggle}   <Link {...t.propsLink(href)}>…</Link>   {t.botaoAjuda(href, label)}   {t.balao}
 */
export function useTutorialMenu(ajudas: Record<string, AjudaMenu>) {
  const ativo = useTutorialAtivo()
  const [dica, setDica] = useState<Dica | null>(null)

  function mostrar(href: string, el: HTMLElement, fixada = false) {
    const r = el.getBoundingClientRect()
    const desktop = window.innerWidth >= 1024
    setDica({
      href,
      top: Math.max(8, Math.min(r.top, window.innerHeight - 290)),
      // No desktop o balão abre à direita do menu; no celular, abaixo do item.
      left: desktop ? Math.min(r.right + 10, Math.max(8, window.innerWidth - 300)) : Math.max(8, Math.min(r.left, window.innerWidth - 296)),
      fixada,
    })
  }
  const esconder = () => setDica((d) => (d && d.fixada ? d : null))

  // Dica fixada pelo toque no "?": fecha com Esc ou ao tocar em outro lugar
  useEffect(() => {
    if (!dica?.fixada) return
    const fechar = () => setDica(null)
    const aoTecla = (e: KeyboardEvent) => { if (e.key === 'Escape') fechar() }
    const t = window.setTimeout(() => {
      document.addEventListener('mousedown', fechar)
      document.addEventListener('touchstart', fechar)
    }, 0)
    document.addEventListener('keydown', aoTecla)
    return () => {
      window.clearTimeout(t)
      document.removeEventListener('mousedown', fechar)
      document.removeEventListener('touchstart', fechar)
      document.removeEventListener('keydown', aoTecla)
    }
  }, [dica?.fixada])

  const propsLink = (href: string) =>
    ativo && ajudas[href]
      ? {
          onMouseEnter: (e: React.MouseEvent<HTMLElement>) => mostrar(href, e.currentTarget),
          onMouseLeave: esconder,
          onFocus: (e: React.FocusEvent<HTMLElement>) => mostrar(href, e.currentTarget),
          onBlur: esconder,
        }
      : {}

  const toggle = (
      <label className="mx-1 mb-2 flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-gray-600 hover:bg-emerald-50 dark:text-gray-300 dark:hover:bg-emerald-900/20">
        <input
          type="checkbox"
          checked={ativo}
          onChange={(e) => { setDica(null); gravarTutorial(e.target.checked) }}
          className="h-3.5 w-3.5 cursor-pointer accent-emerald-600"
        />
        <span className="font-medium">Ativar tutorial</span>
      </label>
  )

  const botaoAjuda = (href: string, label: string) =>
    ativo && ajudas[href] ? (
      <button
        type="button"
        aria-label={`O que é ${label}`}
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          mostrar(href, e.currentTarget.parentElement as HTMLElement, true)
        }}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-emerald-600 hover:bg-emerald-100 dark:text-emerald-400 dark:hover:bg-emerald-900/40"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>
    ) : null

  const ajuda = dica ? ajudas[dica.href] : undefined
  const balao =
    ativo && dica && ajuda && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="tooltip"
            style={{ position: 'fixed', top: dica.top, left: dica.left, zIndex: 9999 }}
            className={cn(
              'w-72 rounded-xl border border-gray-200 bg-white p-3 text-gray-800 shadow-xl dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100',
              !dica.fixada && 'pointer-events-none'
            )}
          >
            <p className="text-sm font-semibold">{ajuda.titulo}</p>
            <p className="mt-1.5 text-xs"><span className="font-semibold">O que é: </span>{ajuda.oQueE}</p>
            <p className="mt-1 text-xs"><span className="font-semibold">O que faz: </span>{ajuda.oQueFaz}</p>
            {ajuda.dica && (
              <p className="mt-1.5 rounded-md bg-emerald-50 px-2 py-1 text-xs text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                <span className="font-semibold">Dica: </span>{ajuda.dica}
              </p>
            )}
          </div>,
          document.body
        )
      : null

  return { ativo, toggle, propsLink, botaoAjuda, balao }
}
