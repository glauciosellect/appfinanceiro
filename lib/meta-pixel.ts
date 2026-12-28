// Pixel da Meta (Facebook/Instagram). Só roda se NEXT_PUBLIC_META_PIXEL_ID estiver
// definido E o visitante aceitou os cookies de marketing. O ID do pixel é público.

export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? ''
export const CONSENT_KEY = 'syncromoney-cookies-marketing'

// Só páginas públicas (nunca dentro do sistema logado).
export const PIXEL_PATHS = ['/', '/register', '/login', '/assinar', '/instalar']

export type MetaEvent = 'PageView' | 'ViewContent' | 'CompleteRegistration' | 'Lead' | 'Purchase'

type Fbq = (...args: unknown[]) => void

export function pixelAtivo(): boolean {
  if (typeof window === 'undefined' || !META_PIXEL_ID) return false
  return window.localStorage.getItem(CONSENT_KEY) === 'aceito'
}

/** Registra a compra uma única vez por assinatura (o eventID também permite a Meta ignorar repetições). */
export function trackCompra(assinaturaId: string, valor: number) {
  if (!pixelAtivo()) return
  const chave = `syncromoney-compra-${assinaturaId}`
  if (window.localStorage.getItem(chave)) return
  carregarPixel()
  const fbq = (window as unknown as { fbq?: Fbq }).fbq
  if (typeof fbq !== 'function') return
  fbq('track', 'Purchase', { value: valor, currency: 'BRL' }, { eventID: chave })
  window.localStorage.setItem(chave, '1')
}

/** Dispara um evento padrão da Meta. Não faz nada sem ID ou sem consentimento. */
export function trackMeta(evento: MetaEvent, params?: Record<string, unknown>) {
  if (!pixelAtivo()) return
  const fbq = (window as unknown as { fbq?: Fbq }).fbq
  if (typeof fbq === 'function') fbq('track', evento, params)
}

interface FbqFn {
  (...args: unknown[]): void
  queue: unknown[]
  loaded: boolean
  version: string
  push: unknown
  callMethod?: (...args: unknown[]) => void
}

/** Injeta o fbevents.js uma única vez. */
export function carregarPixel() {
  if (typeof window === 'undefined' || !META_PIXEL_ID) return
  const w = window as unknown as { fbq?: FbqFn; _fbq?: unknown }
  if (w.fbq) return
  const n = ((...args: unknown[]) => {
    if (n.callMethod) n.callMethod(...args)
    else n.queue.push(args)
  }) as FbqFn
  n.queue = []
  n.loaded = true
  n.version = '2.0'
  n.push = n
  w.fbq = n
  w._fbq = n
  const s = document.createElement('script')
  s.async = true
  s.src = 'https://connect.facebook.net/en_US/fbevents.js'
  document.head.appendChild(s)
  n('init', META_PIXEL_ID)
}

export const CONSENT_EVENT = 'syncromoney-consent'
