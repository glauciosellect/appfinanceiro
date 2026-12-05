// Google Agenda no servidor (nunca importar em componente de navegador).
// Mesmo padrão do SyncroLex/SyncroFlow (OAuth com GOOGLE_CLIENT_ID/SECRET, token de renovação, evento criado/alterado/apagado
// pelo ID guardado), com duas melhorias: tokens em tabela só do servidor e "state" aleatório conferido por cookie.
import type { SupabaseClient } from '@supabase/supabase-js'

const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const CALENDAR_API = 'https://www.googleapis.com/calendar/v3'
// Escopo mínimo para criar, alterar e apagar eventos; e-mail só para mostrar qual conta está conectada.
export const ESCOPOS = ['https://www.googleapis.com/auth/calendar.events', 'https://www.googleapis.com/auth/userinfo.email']

export function googleConfigurado(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
}

export function urlAutorizacao(redirectUri: string, state: string): string {
  const p = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: ESCOPOS.join(' '),
    access_type: 'offline',
    prompt: 'consent',
    state,
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`
}

interface Tokens { access_token: string; refresh_token?: string; expiry_date: number }

async function pedirTokens(corpo: Record<string, string>): Promise<Tokens> {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, ...corpo }),
  })
  const data = await res.json() as { access_token?: string; refresh_token?: string; expires_in?: number; error_description?: string }
  if (!res.ok || !data.access_token) throw new Error(data.error_description ?? 'Falha ao falar com o Google')
  return { access_token: data.access_token, refresh_token: data.refresh_token, expiry_date: Date.now() + (data.expires_in ?? 3600) * 1000 }
}

export const trocarCodigo = (code: string, redirectUri: string) =>
  pedirTokens({ code, redirect_uri: redirectUri, grant_type: 'authorization_code' })

export async function emailDaConta(accessToken: string): Promise<string> {
  const res = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', { headers: { Authorization: `Bearer ${accessToken}` } })
  const d = await res.json() as { email?: string }
  return d.email ?? ''
}

export async function revogar(token: string): Promise<void> {
  await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, { method: 'POST' }).catch(() => {})
}

export interface Conexao { email: string | null; calendar_id: string; access_token: string | null; refresh_token: string | null; token_expiry: string | null }

export async function lerConexao(admin: SupabaseClient, userId: string): Promise<Conexao | null> {
  const { data } = await admin.from('google_agenda_conexoes').select('email, calendar_id, access_token, refresh_token, token_expiry').eq('user_id', userId).maybeSingle()
  return (data as Conexao | null) ?? null
}

/** Token válido (renova com o refresh_token quando falta menos de 1 minuto). Null = precisa reconectar. */
export async function tokenValido(admin: SupabaseClient, userId: string, c: Conexao): Promise<string | null> {
  const exp = c.token_expiry ? new Date(c.token_expiry).getTime() : 0
  if (c.access_token && Date.now() < exp - 60_000) return c.access_token
  if (!c.refresh_token) return null
  try {
    const t = await pedirTokens({ refresh_token: c.refresh_token, grant_type: 'refresh_token' })
    await admin.from('google_agenda_conexoes').update({
      access_token: t.access_token, token_expiry: new Date(t.expiry_date).toISOString(), updated_at: new Date().toISOString(),
    }).eq('user_id', userId)
    return t.access_token
  } catch {
    return null
  }
}

export interface EventoGoogle {
  summary: string
  description?: string
  location?: string
  start: { dateTime?: string; date?: string; timeZone?: string }
  end: { dateTime?: string; date?: string; timeZone?: string }
}

const base = (cal: string) => `${CALENDAR_API}/calendars/${encodeURIComponent(cal)}/events`
const cab = (t: string) => ({ Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' })

export async function criarEvento(token: string, cal: string, ev: EventoGoogle): Promise<string | null> {
  const res = await fetch(base(cal), { method: 'POST', headers: cab(token), body: JSON.stringify(ev) })
  const d = await res.json() as { id?: string }
  return res.ok ? d.id ?? null : null
}

/** true = atualizado; 'inexistente' = o evento foi apagado no Google (criar de novo); false = falhou. */
export async function atualizarEvento(token: string, cal: string, id: string, ev: EventoGoogle): Promise<true | 'inexistente' | false> {
  const res = await fetch(`${base(cal)}/${encodeURIComponent(id)}`, { method: 'PATCH', headers: cab(token), body: JSON.stringify(ev) })
  if (res.status === 404 || res.status === 410) return 'inexistente'
  return res.ok ? true : false
}

export async function apagarEvento(token: string, cal: string, id: string): Promise<boolean> {
  const res = await fetch(`${base(cal)}/${encodeURIComponent(id)}`, { method: 'DELETE', headers: cab(token) })
  return res.ok || res.status === 404 || res.status === 410
}
