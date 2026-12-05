import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { emailDaConta, trocarCodigo } from '@/lib/google/agenda'

const VOLTAS = ['/agenda', '/intro/agenda']

export async function GET(req: NextRequest) {
  const origem = req.nextUrl.origin
  const [nonce, voltaCookie] = (req.cookies.get('gcal_state')?.value ?? '').split('|')
  const volta = VOLTAS.includes(voltaCookie) ? voltaCookie : '/agenda'
  const fim = (resultado: string) => {
    const r = NextResponse.redirect(`${origem}${volta}?google=${resultado}`)
    r.cookies.delete({ name: 'gcal_state', path: '/api/google-agenda' })
    return r
  }

  const code = req.nextUrl.searchParams.get('code')
  const state = req.nextUrl.searchParams.get('state')
  if (req.nextUrl.searchParams.get('error') || !code || !state || !nonce || state !== nonce) return fim('erro')

  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user) return fim('erro')

  try {
    const tokens = await trocarCodigo(code, `${origem}/api/google-agenda/callback`)
    const email = await emailDaConta(tokens.access_token)
    const admin = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
    // O Google só devolve o refresh_token no primeiro consentimento: se não vier, mantém o que já existe.
    const { data: atual } = await admin.from('google_agenda_conexoes').select('refresh_token').eq('user_id', user.id).maybeSingle()
    const { error } = await admin.from('google_agenda_conexoes').upsert({
      user_id: user.id,
      email,
      calendar_id: 'primary',
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token ?? (atual as { refresh_token: string | null } | null)?.refresh_token ?? null,
      token_expiry: new Date(tokens.expiry_date).toISOString(),
      updated_at: new Date().toISOString(),
    })
    return fim(error ? 'erro' : 'sucesso')
  } catch {
    return fim('erro')
  }
}
