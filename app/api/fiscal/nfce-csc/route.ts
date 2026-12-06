import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { atualizarCscEmpresa, isTokenConfigured } from '@/lib/fiscal/contora'
import { validarCsc } from '@/lib/fiscal/csc'

// Cadastra o CSC da NFC-e da empresa na Contora. O token é repassado direto ao servidor
// da Contora e NÃO é gravado no nosso banco, nem logado, nem devolvido na resposta.
// Guardamos só o ID do CSC e um indicador de que o cadastro foi aceito.
export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const body = await req.json().catch(() => ({})) as { csc_id?: string; csc_token?: string }
  const erroValidacao = validarCsc(body.csc_id, body.csc_token)
  if (erroValidacao) return NextResponse.json({ error: erroValidacao }, { status: 400 })

  if (!isTokenConfigured()) {
    return NextResponse.json({ error: 'Token Fiscal Contora não configurado.' }, { status: 400 })
  }

  const { data: cfg } = await supabase
    .from('fiscal_config')
    .select('contora_company_id, ambiente')
    .eq('user_id', user.id)
    .single()
  if (!cfg?.contora_company_id) {
    return NextResponse.json({ error: 'Ative o módulo fiscal e cadastre a empresa (Configurações > Fiscal) antes de informar o CSC.' }, { status: 400 })
  }
  const ambiente = (cfg.ambiente as 'homologacao' | 'producao' | undefined) ?? 'homologacao'

  const csc_id = String(body.csc_id).trim()
  const r = await atualizarCscEmpresa(cfg.contora_company_id, { csc_id, csc_token: String(body.csc_token).trim() }, ambiente)
  if (!r.ok) {
    return NextResponse.json({ error: `A Contora recusou o CSC: ${r.erro ?? 'erro desconhecido'}` }, { status: 422 })
  }

  const { error } = await supabase.from('fiscal_config').update({
    nfce_csc_id: csc_id,
    nfce_csc_ok: true,
    updated_at: new Date().toISOString(),
  }).eq('user_id', user.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true, csc_id })
}

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  const { data } = await supabase.from('fiscal_config').select('nfce_csc_id, nfce_csc_ok, contora_company_id').eq('user_id', user.id).single()
  return NextResponse.json({
    csc_id: data?.nfce_csc_id ?? null,
    ok: !!data?.nfce_csc_ok,
    empresa_ativa: !!data?.contora_company_id,
  })
}
