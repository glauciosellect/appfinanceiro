import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import type { Assinatura } from '@/lib/supabase/assinatura'
import { resolverSistema, type Sistema } from '@/lib/intro/sistema'
import { lerVerComo } from '@/lib/vitalicio/ver-como'

export interface ContextoSistema {
  user: User
  assinatura: Assinatura | null
  sistema: Sistema
}

// Carrega usuário + assinatura e resolve qual sistema (intro/padrão) abre.
// Retorna null se não houver usuário logado.
export async function carregarContextoSistema(): Promise<ContextoSistema | null> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('assinaturas')
    .select('*')
    .eq('user_id', user.id)
    .single()
  const assinatura = (data as Assinatura | null) ?? null

  // "Ver como" do e-mail vitalício: INTRO abre o sistema /intro com uma
  // assinatura simulada (só na memória do navegador, nada é gravado).
  if (lerVerComo(user.email) === 'intro') {
    const simulada = { ...(assinatura ?? {}), id: 'ver-como', user_id: user.id, plano: 'intro', status: 'active', valor: 57.9 } as Assinatura
    return { user, assinatura: simulada, sistema: 'intro' }
  }

  const sistema = resolverSistema({
    assinatura,
    email: user.email,
    planoEscolhido: user.user_metadata?.plano_escolhido,
  })
  return { user, assinatura, sistema }
}

export function rotaInicial(sistema: Sistema): string {
  return sistema === 'intro' ? '/intro' : '/dashboard'
}
