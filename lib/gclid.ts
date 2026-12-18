// gclid = código do clique do anúncio do Google. Serve só para o Google Ads saber qual
// anúncio gerou a venda. Só é guardado depois que o visitante aceitou os cookies de marketing
// (mesma escolha do GTM e do pixel da Meta) e nunca é enviado para outro lugar além do
// próprio cadastro no Supabase e, na venda, ao Google Ads.

const CHAVE = 'syncromoney-gclid'
const VALIDADE_MS = 90 * 24 * 60 * 60 * 1000 // o Google aceita conversões de até 90 dias
const PADRAO = /^[A-Za-z0-9_-]{10,200}$/

/** Guarda o gclid da URL atual (se houver) — chamar só com consentimento aceito. */
export function guardarGclidDaUrl() {
  if (typeof window === 'undefined') return
  if (window.localStorage.getItem('syncromoney-cookies-marketing') !== 'aceito') return
  const gclid = new URLSearchParams(window.location.search).get('gclid')
  if (!gclid || !PADRAO.test(gclid)) return
  window.localStorage.setItem(CHAVE, JSON.stringify({ gclid, em: Date.now() }))
}

/** Lê o gclid guardado (e ainda válido). Sem consentimento aceito, devolve undefined. */
export function lerGclid(): string | undefined {
  if (typeof window === 'undefined') return undefined
  if (window.localStorage.getItem('syncromoney-cookies-marketing') !== 'aceito') return undefined
  try {
    const bruto = window.localStorage.getItem(CHAVE)
    if (!bruto) return undefined
    const { gclid, em } = JSON.parse(bruto) as { gclid?: string; em?: number }
    if (!gclid || !em || Date.now() - em > VALIDADE_MS || !PADRAO.test(gclid)) return undefined
    return gclid
  } catch {
    return undefined
  }
}
