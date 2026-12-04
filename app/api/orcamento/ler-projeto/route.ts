import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { assinaturaAtiva, ehEmailVitalicio, emTrialPro, isPro, type Assinatura } from '@/lib/supabase/assinatura'
import {
  FRANQUIA_MENSAL, PROMPT_LEITURA, TAMANHO_MAX_PDF, custoUsd, extrairItens, iaConfigurada,
} from '@/lib/orcamento/ia/ler-projeto'

export const maxDuration = 120

export async function POST(req: NextRequest) {
  if (!iaConfigurada()) {
    return NextResponse.json({ error: 'A leitura de projeto ainda não está ligada.' }, { status: 503 })
  }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  // Só PRO/PREMIUM (ou trial). O INTRO não inclui leitura de projeto.
  const { data: ass } = await supabase.from('assinaturas').select('*').eq('user_id', user.id).maybeSingle()
  const assinatura = ass as Assinatura | null
  const liberado = ehEmailVitalicio(user.email) || isPro(assinatura) || (!assinaturaAtiva(assinatura) && emTrialPro(user.created_at))
  if (!liberado) return NextResponse.json({ error: 'A leitura de projeto faz parte do plano PRO.' }, { status: 403 })

  const form = await req.formData().catch(() => null)
  const arquivo = form?.get('arquivo')
  if (!(arquivo instanceof File) || arquivo.type !== 'application/pdf') {
    return NextResponse.json({ error: 'Envie um arquivo PDF.' }, { status: 400 })
  }
  if (arquivo.size > TAMANHO_MAX_PDF) return NextResponse.json({ error: 'PDF maior que 10 MB.' }, { status: 413 })

  const admin = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
  const mes = new Date().toISOString().slice(0, 7)

  // Franquia mensal por usuário
  const { count } = await admin.from('leituras_projeto').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('mes', mes)
  if ((count ?? 0) >= FRANQUIA_MENSAL) {
    return NextResponse.json({ error: `Você já usou as ${FRANQUIA_MENSAL} leituras de projeto deste mês.` }, { status: 429 })
  }
  // Teto global de gasto (US$)
  const teto = Number(process.env.IA_TETO_USD ?? 10)
  const { data: gastos } = await admin.from('leituras_projeto').select('custo_usd')
  const gasto = (gastos ?? []).reduce((s, g) => s + Number((g as { custo_usd: number }).custo_usd), 0)
  if (gasto >= teto) return NextResponse.json({ error: 'Limite de testes da leitura de projeto atingido.' }, { status: 429 })

  const base64 = Buffer.from(await arquivo.arrayBuffer()).toString('base64')
  const resp = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY!, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-5-5',
      max_tokens: 4000,
      messages: [{ role: 'user', content: [
        { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: base64 } },
        { type: 'text', text: PROMPT_LEITURA },
      ] }],
    }),
  })
  if (!resp.ok) return NextResponse.json({ error: 'Não consegui ler o projeto agora. Tente de novo.' }, { status: 502 })
  const j = await resp.json() as { content?: { type: string; text?: string }[]; usage?: { input_tokens?: number; output_tokens?: number } }
  const tin = j.usage?.input_tokens ?? 0
  const tout = j.usage?.output_tokens ?? 0
  await admin.from('leituras_projeto').insert({ user_id: user.id, mes, tokens_entrada: tin, tokens_saida: tout, custo_usd: custoUsd(tin, tout) })

  const texto = (j.content ?? []).filter((c) => c.type === 'text').map((c) => c.text ?? '').join('\n')
  const lido = extrairItens(texto)
  if (!lido) return NextResponse.json({ error: 'Não consegui entender o projeto. Confira o PDF.' }, { status: 422 })
  return NextResponse.json({ ...lido, restantes: Math.max(0, FRANQUIA_MENSAL - (count ?? 0) - 1) })
}
