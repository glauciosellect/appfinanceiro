import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { googleConfigurado, lerConexao, tokenValido } from '@/lib/google/agenda'

// Nunca devolve token: só se está configurado, conectado, em qual conta e se precisa reconectar.
export async function GET() {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  if (!googleConfigurado()) return NextResponse.json({ configurado: false, conectado: false })

  const admin = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
  const c = await lerConexao(admin, user.id).catch(() => null)
  if (!c) return NextResponse.json({ configurado: true, conectado: false })
  const token = await tokenValido(admin, user.id, c)
  return NextResponse.json({ configurado: true, conectado: true, email: c.email, precisaReconectar: !token })
}
