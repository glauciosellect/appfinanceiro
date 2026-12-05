import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { lerConexao, revogar } from '@/lib/google/agenda'

export async function POST() {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  const admin = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
  const c = await lerConexao(admin, user.id).catch(() => null)
  if (c?.refresh_token || c?.access_token) await revogar((c.refresh_token ?? c.access_token)!)
  await admin.from('google_agenda_conexoes').delete().eq('user_id', user.id)
  return NextResponse.json({ ok: true })
}
