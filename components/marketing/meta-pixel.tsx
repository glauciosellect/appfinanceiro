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
  trackCompra,
  pixelAtivo,
} from '@/lib/meta-pixel'
import { createClient } from '@/lib/supabase/client'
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

  // Compra: a volta do pagamento (?assinatura=sucesso) não prova que pagou — no cartão o
  // cliente pode chegar antes do aviso do Asaas. Só conta quando o banco mostra a assinatura
  // ativa; o valor é o realmente cobrado. Só com os cookies de marketing aceitos.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('assinatura') !== 'sucesso') return
    if (!pixelAtivo()) return
    let tentativas = 0
    let parar = false
    async function conferir() {
      const supabase = createClient()
      const { data: sessao } = await supabase.auth.getUser()
      if (!sessao.user || parar) return
      const { data } = await supabase
        .from('assinaturas')
        .select('status, valor, asaas_subscription_id')
        .eq('user_id', sessao.user.id)
        .maybeSingle()
      if (parar) return
      if (data?.status === 'active' && data.asaas_subscription_id) {
        trackCompra(data.asaas_subscription_id, Number(data.valor))
      } else if (++tentativas < 24) {
        setTimeout(conferir, 5000)
      }
    }
    conferir()
    return () => {
      parar = true
    }
  }, [pathname])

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
