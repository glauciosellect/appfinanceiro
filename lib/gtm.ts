// Google Tag Manager (contêiner GTM-M9FL5XSJ, conta contato@nusystem.com.br).
// O ID do contêiner é público. Só carrega nas páginas públicas e depois que o
// visitante aceitou os cookies de marketing (mesma escolha do pixel da Meta).
// Eventos enviados ao dataLayer NUNCA levam dados pessoais (sem e-mail, nome, CPF).

export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID ?? 'GTM-M9FL5XSJ'

export type GtmEvent = 'cadastro_concluido' | 'iniciar_checkout'

type DataLayerWindow = Window & { dataLayer?: Record<string, unknown>[] }

export function carregarGtm() {
  if (typeof window === 'undefined' || !GTM_ID) return
  const w = window as DataLayerWindow
  if (document.getElementById('gtm-script')) return
  w.dataLayer = w.dataLayer || []
  w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
  const s = document.createElement('script')
  s.id = 'gtm-script'
  s.async = true
  s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`
  document.head.appendChild(s)
}

/** Envia um evento ao dataLayer. Não faz nada sem consentimento. */
export function trackGtm(evento: GtmEvent, params?: Record<string, string | number>) {
  if (typeof window === 'undefined' || !GTM_ID) return
  if (window.localStorage.getItem('syncromoney-cookies-marketing') !== 'aceito') return
  const w = window as DataLayerWindow
  w.dataLayer = w.dataLayer || []
  w.dataLayer.push({ event: evento, ...params })
}
