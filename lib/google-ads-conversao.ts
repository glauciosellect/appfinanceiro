import type { SupabaseClient } from '@supabase/supabase-js'

// Conversão de COMPRA enviada ao Google Ads a partir do webhook do Asaas.
// Só a PRIMEIRA cobrança paga de cada usuário conta (tabela conversoes_google_ads, user_id único).
// Envia apenas o código do clique (gclid), o valor e a data: nenhum dado pessoal.
// Nunca lança erro: uma falha aqui não pode atrapalhar a liberação do acesso do cliente.
//
// Variáveis de ambiente (Vercel, Sensitive). Sem elas a conversão fica 'pendente' no banco:
//   GOOGLE_ADS_DEVELOPER_TOKEN, GOOGLE_ADS_CLIENT_ID, GOOGLE_ADS_CLIENT_SECRET,
//   GOOGLE_ADS_REFRESH_TOKEN, GOOGLE_ADS_CUSTOMER_ID (sem traços, ex.: 8436290992),
//   GOOGLE_ADS_CONVERSION_ACTION_ID, e opcional GOOGLE_ADS_LOGIN_CUSTOMER_ID (conta gerente)
//   e GOOGLE_ADS_API_VERSION.

interface Entrada {
  userId: string
  paymentId: string
  valor: number
  plano: string
}

interface ConfigAds {
  developerToken: string
  clientId: string
  clientSecret: string
  refreshToken: string
  customerId: string
  conversionActionId: string
  loginCustomerId?: string
  version: string
}

function config(): ConfigAds | null {
  const e = process.env
  const customerId = e.GOOGLE_ADS_CUSTOMER_ID?.replace(/\D/g, '')
  const conversionActionId = e.GOOGLE_ADS_CONVERSION_ACTION_ID?.replace(/\D/g, '')
  const { GOOGLE_ADS_DEVELOPER_TOKEN: developerToken, GOOGLE_ADS_CLIENT_ID: clientId,
    GOOGLE_ADS_CLIENT_SECRET: clientSecret, GOOGLE_ADS_REFRESH_TOKEN: refreshToken } = e
  if (!developerToken || !clientId || !clientSecret || !refreshToken || !customerId || !conversionActionId) return null
  return {
    developerToken, clientId, clientSecret, refreshToken, customerId, conversionActionId,
    loginCustomerId: e.GOOGLE_ADS_LOGIN_CUSTOMER_ID?.replace(/\D/g, '') || undefined,
    version: e.GOOGLE_ADS_API_VERSION || 'v21',
  }
}

function dataGoogle(d: Date) {
  // Formato exigido: "aaaa-mm-dd hh:mm:ss+00:00"
  return d.toISOString().slice(0, 19).replace('T', ' ') + '+00:00'
}

async function enviar(cfg: ConfigAds, gclid: string, e: Entrada) {
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      refresh_token: cfg.refreshToken,
      grant_type: 'refresh_token',
    }),
    signal: AbortSignal.timeout(8000),
  })
  if (!tokenRes.ok) throw new Error(`OAuth Google falhou (${tokenRes.status})`)
  const { access_token } = (await tokenRes.json()) as { access_token: string }

  const res = await fetch(
    `https://googleads.googleapis.com/${cfg.version}/customers/${cfg.customerId}:uploadClickConversions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${access_token}`,
        'developer-token': cfg.developerToken,
        'Content-Type': 'application/json',
        ...(cfg.loginCustomerId ? { 'login-customer-id': cfg.loginCustomerId } : {}),
      },
      body: JSON.stringify({
        conversions: [{
          gclid,
          conversionAction: `customers/${cfg.customerId}/conversionActions/${cfg.conversionActionId}`,
          conversionDateTime: dataGoogle(new Date()),
          conversionValue: e.valor,
          currencyCode: 'BRL',
          orderId: e.paymentId, // o Google ignora repetições do mesmo orderId
        }],
        partialFailure: true,
      }),
      signal: AbortSignal.timeout(8000),
    },
  )
  const corpo = (await res.json().catch(() => ({}))) as { partialFailureError?: { message?: string }; error?: { message?: string } }
  if (!res.ok) throw new Error(corpo.error?.message ?? `Google Ads respondeu ${res.status}`)
  if (corpo.partialFailureError) throw new Error(corpo.partialFailureError.message ?? 'Falha parcial no Google Ads')
}

export async function registrarConversaoCompra(supabase: SupabaseClient, e: Entrada) {
  try {
    // Só a primeira compra do usuário: se a linha já existe, não faz nada.
    const { data: criada, error } = await supabase
      .from('conversoes_google_ads')
      .upsert(
        { user_id: e.userId, asaas_payment_id: e.paymentId, valor: e.valor, plano: e.plano },
        { onConflict: 'user_id', ignoreDuplicates: true },
      )
      .select('id')
    if (error) {
      console.error('Conversão Google Ads: falha ao registrar:', error.message)
      return
    }
    if (!criada || criada.length === 0) return // já contada antes (renovação ou reenvio do webhook)
    const id = criada[0].id as string

    const { data: usuario } = await supabase.auth.admin.getUserById(e.userId)
    const gclid = usuario?.user?.user_metadata?.gclid as string | undefined
    if (!gclid) {
      await supabase.from('conversoes_google_ads').update({ status: 'sem_gclid' }).eq('id', id)
      return
    }
    await supabase.from('conversoes_google_ads').update({ gclid }).eq('id', id)

    const cfg = config()
    if (!cfg) return // credenciais ainda não configuradas: fica 'pendente'

    try {
      await enviar(cfg, gclid, e)
      await supabase.from('conversoes_google_ads')
        .update({ status: 'enviada', enviada_em: new Date().toISOString(), erro: null }).eq('id', id)
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('Conversão Google Ads: falha no envio:', msg)
      await supabase.from('conversoes_google_ads').update({ status: 'erro', erro: msg.slice(0, 500) }).eq('id', id)
    }
  } catch (err) {
    console.error('Conversão Google Ads: erro inesperado:', err)
  }
}
