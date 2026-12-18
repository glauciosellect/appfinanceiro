'use client'

import { useEffect, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  CONSENT_EVENT,
  CONSENT_KEY,
  META_PIXEL_ID,
  PIXEL_PATHS,
  carregarPixel,
  trackMeta,
} from '@/lib/meta-pixel'
import { GTM_ID, carregarGtm } from '@/lib/gtm'
import { guardarGclidDaUrl } from '@/lib/gclid'

/** Aviso de cookies + pixel da Meta. Só aparece nas páginas públicas e só se houver ID configurado. */
export function MetaPixel() {
  const pathname = usePathname()
  const publica = PIXEL_PATHS.includes(pathname)
  // undefined no servidor (nada é exibido); depois null (ainda não escolheu), 'aceito' ou 'recusado'.
  const consent = useSyncExternalStore(
    (cb) => {
      window.addEventListener(CONSENT_EVENT, cb)
      return () => window.removeEventListener(CONSENT_EVENT, cb)
    },
    () => window.localStorage.getItem(CONSENT_KEY),
    () => undefined,
  )

  useEffect(() => {
    if (consent !== 'aceito' || !publica) return
    guardarGclidDaUrl()
    if (GTM_ID) carregarGtm()
    if (!META_PIXEL_ID) return
    carregarPixel()
    trackMeta('PageView')
    if (pathname === '/') trackMeta('ViewContent', { content_name: 'SyncroMoney' })
  }, [consent, publica, pathname])

  function escolher(valor: 'aceito' | 'recusado') {
    window.localStorage.setItem(CONSENT_KEY, valor)
    window.dispatchEvent(new Event(CONSENT_EVENT))
  }

  if ((!META_PIXEL_ID && !GTM_ID) || !publica || consent !== null) return null

  return (
    <div
      role="dialog"
      aria-label="Aviso de cookies"
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-xl rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-xl"
    >
      <p className="text-sm text-[#374151]">
        Usamos cookies para medir a eficácia dos nossos anúncios (Google e Meta). Você pode recusar sem perder nenhuma função.{' '}
        <Link href="/cookies" className="underline">Saiba mais</Link>.
      </p>
      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => escolher('recusado')}
          className="rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-sm text-[#374151]"
        >
          Recusar
        </button>
        <button
          type="button"
          onClick={() => escolher('aceito')}
          className="rounded-lg bg-green-600 px-3 py-1.5 text-sm font-medium text-white"
        >
          Aceitar
        </button>
      </div>
    </div>
  )
}
