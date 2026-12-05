import { randomBytes } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { googleConfigurado, urlAutorizacao } from '@/lib/google/agenda'

const VOLTAS = ['/agenda', '/intro/agenda']

export async function GET(req: NextRequest) {
  const origem = req.nextUrl.origin
  const volta = VOLTAS.includes(req.nextUrl.searchParams.get('volta') ?? '') ? req.nextUrl.searchParams.get('volta')! : '/agenda'
  if (!googleConfigurado()) return NextResponse.redirect(`${origem}${volta}?google=nao_configurado`)

  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user) return NextResponse.redirect(`${origem}/`)

  const nonce = randomBytes(16).toString('hex')
  const res = NextResponse.redirect(urlAutorizacao(`${origem}/api/google-agenda/callback`, nonce))
  res.cookies.set('gcal_state', `${nonce}|${volta}`, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 600, path: '/api/google-agenda' })
  return res
}
