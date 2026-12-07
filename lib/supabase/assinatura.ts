import { createClient } from '@/lib/supabase/client'

export type StatusAssinatura = 'pending' | 'active' | 'past_due' | 'canceled'
export type PlanoAssinatura = 'intro' | 'pro' | 'premium'
export type BillingType = 'PIX' | 'CREDIT_CARD'

// Acesso vitalício por e-mail (dono/desenvolvedor) — bypassa a tabela
// `assinaturas` por completo, nunca escreve/lê estado de cobrança pra
// isso. Configurar em NEXT_PUBLIC_LIFETIME_EMAILS (.env.local), lista
// separada por vírgula. Fonte ÚNICA desta checagem — todo lugar que
// decide acesso PRO/PREMIUM (SubscriptionGuard, usePlan, tela de
// Configurações, tela de Assinar) deve chamar `ehEmailVitalicio` em vez
// de reimplementar o parse do env var.
const EMAILS_VITALICIOS = (process.env.NEXT_PUBLIC_LIFETIME_EMAILS ?? '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean)

export function ehEmailVitalicio(email: string | null | undefined): boolean {
  return Boolean(email) && EMAILS_VITALICIOS.includes(email!.toLowerCase())
}

export interface Assinatura {
  id: string
  user_id: string
  plano: PlanoAssinatura
  asaas_customer_id: string | null
  asaas_subscription_id: string | null
  billing_type: BillingType | null
  status: StatusAssinatura
  valor: number
  proximo_vencimento: string | null
  ultimo_pagamento_em: string | null
  // Cobrança em atraso (webhook PAYMENT_OVERDUE): vencimento e link da fatura no Asaas.
  vencido_desde?: string | null
  link_pagamento?: string | null
  created_at: string
  updated_at: string
}

export async function getAssinatura(userId: string): Promise<Assinatura | null> {
  const supabase = createClient()
  const { data } = await supabase
    .from('assinaturas')
    .select('*')
    .eq('user_id', userId)
    .single()
  return data as Assinatura | null
}

// Vale para os 3 planos (Intro, Pro e Premium): todas as checagens de acesso passam
// por aqui. Pagamento em atraso continua liberado durante a carência.
export function assinaturaAtiva(assinatura: Assinatura | null): boolean {
  if (!assinatura) return false
  return assinatura.status === 'active' || emCarencia(assinatura) || canceladaComPeriodoPago(assinatura)
}

// Cancelou: continua com acesso até o fim do período já pago (proximo_vencimento).
export function canceladaComPeriodoPago(assinatura: Assinatura | null): boolean {
  if (assinatura?.status !== 'canceled' || !assinatura.proximo_vencimento) return false
  return hojeLocal() < assinatura.proximo_vencimento.slice(0, 10)
}

// Dias de tolerância depois do vencimento de uma cobrança não paga. Durante esse
// prazo o acesso continua, com faixa de aviso; depois, bloqueia.
export const CARENCIA_DIAS = 3

// Data (YYYY-MM-DD) do último dia de acesso de uma assinatura em atraso:
// vencimento + CARENCIA_DIAS. Ex.: venceu 26/12 → usa até 29/12, bloqueia em 30/12.
export function ultimoDiaCarencia(assinatura: Assinatura | null): string | null {
  if (!assinatura || assinatura.status !== 'past_due') return null
  // Sem a data (registro antigo), conta a partir de quando entrou em atraso.
  const base = assinatura.vencido_desde ?? assinatura.updated_at?.slice(0, 10)
  if (!base) return null
  const d = new Date(base + 'T12:00:00')
  d.setDate(d.getDate() + CARENCIA_DIAS)
  return d.toISOString().slice(0, 10)
}

function hojeLocal(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function emCarencia(assinatura: Assinatura | null): boolean {
  const ultimo = ultimoDiaCarencia(assinatura)
  return Boolean(ultimo) && hojeLocal() <= ultimo!
}

export const TRIAL_DIAS = 14

// Trial gratuito de 14 dias a partir do cadastro. Vale para qualquer plano
// escolhido no cadastro (Intro, PRO ou Premium). `criadoEm` é
// auth.users.created_at do usuário logado.
export function emTrialPro(criadoEm: string | null | undefined): boolean {
  if (!criadoEm) return false
  const inicio = new Date(criadoEm).getTime()
  const fimTrial = inicio + TRIAL_DIAS * 24 * 60 * 60 * 1000
  return Date.now() < fimTrial
}

export function diasRestantesTrial(criadoEm: string | null | undefined): number {
  if (!criadoEm) return 0
  const inicio = new Date(criadoEm).getTime()
  const fimTrial = inicio + TRIAL_DIAS * 24 * 60 * 60 * 1000
  const restante = Math.ceil((fimTrial - Date.now()) / (24 * 60 * 60 * 1000))
  return Math.max(0, restante)
}

// Tem qualquer plano pago ATIVO (PRO ou PREMIUM) — libera tudo que não é
// exclusivo do módulo fiscal/PDV. Note: isto NÃO considera o trial — use
// `podeUsarPro()` para a checagem completa (assinatura ativa OU em trial).
export function isPro(assinatura: Assinatura | null): boolean {
  // O plano INTRO é um sistema à parte (/intro): não libera nada do app PRO/PREMIUM.
  return assinaturaAtiva(assinatura) && assinatura?.plano !== 'intro'
}

// Tem especificamente o plano PREMIUM ativo — libera o que é exclusivo
// dele (NF-e, NFS-e, NF-C, PDV, Caixa). Para o acesso durante o trial, use `podeUsarPremium`.
export function isPremium(assinatura: Assinatura | null): boolean {
  return assinaturaAtiva(assinatura) && assinatura?.plano === 'premium'
}

// Checagem completa de acesso ao nível PRO: assinatura PRO/PREMIUM ativa,
// OU ainda dentro dos 14 dias de trial gratuito (mesmo sem nunca ter
// assinado nada — `assinatura` pode ser null neste caso).
export function podeUsarPro(assinatura: Assinatura | null, criadoEm: string | null | undefined): boolean {
  return isPro(assinatura) || emTrialPro(criadoEm)
}

// Acesso ao conteúdo PREMIUM: assinatura PREMIUM ativa, OU trial de 14 dias de
// quem escolheu o Premium no cadastro (user_metadata.plano_escolhido). Essa
// preferência é editável pelo usuário, mas só vale dentro dos 14 dias do cadastro
// e nunca sobrepõe uma assinatura paga ativa de outro plano.
export function podeUsarPremium(
  assinatura: Assinatura | null,
  criadoEm: string | null | undefined,
  planoEscolhido: unknown
): boolean {
  if (isPremium(assinatura)) return true
  return !assinaturaAtiva(assinatura) && emTrialPro(criadoEm) && planoEscolhido === 'premium'
}

// Acesso ao sistema INTRO (/intro): assinatura INTRO ativa, OU ainda dentro
// dos 14 dias de trial gratuito contados do cadastro.
export function podeUsarIntro(assinatura: Assinatura | null, criadoEm: string | null | undefined): boolean {
  const intro = assinaturaAtiva(assinatura) && assinatura?.plano === 'intro'
  return intro || emTrialPro(criadoEm)
}
