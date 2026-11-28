import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { buscarAssinatura, buscarPagamentosDaAssinatura } from '@/lib/asaas'

// Usar service role para operações de webhook (sem RLS) — mesmo padrão do
// antigo app/api/stripe/webhook/route.ts.
function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

interface AsaasWebhookPayload {
  event: string
  payment?: {
    id: string
    customer?: string
    subscription?: string
    status?: string
    value?: number
    billingType?: string
    externalReference?: string | null
    dueDate?: string
    invoiceUrl?: string
  }
}

export async function POST(req: NextRequest) {
  const authToken = req.headers.get('asaas-access-token')

  if (!authToken || authToken !== process.env.ASAAS_WEBHOOK_TOKEN) {
    return NextResponse.json({ error: 'Token inválido' }, { status: 401 })
  }

  const body = (await req.json()) as AsaasWebhookPayload
  const { event, payment } = body

  if (!payment?.subscription) {
    // Eventos sem pagamento/assinatura associados (ou fora do fluxo de
    // assinatura recorrente) — não há o que atualizar, mas retornamos 200
    // para a Asaas não ficar retentando.
    return NextResponse.json({ received: true })
  }

  const supabase = getSupabaseAdmin()

  let { data: assinaturaRow } = await supabase
    .from('assinaturas')
    .select('id, user_id')
    .eq('asaas_subscription_id', payment.subscription)
    .maybeSingle()

  // Pagamento por cartão: a assinatura só nasce no Asaas depois que o cliente paga no checkout,
  // então ainda não temos o id dela. Localiza pelo cliente Asaas e guarda o id para os próximos eventos.
  if (!assinaturaRow && payment.customer) {
    const { data: porCliente } = await supabase
      .from('assinaturas')
      .select('id, user_id')
      .eq('asaas_customer_id', payment.customer)
      .maybeSingle()
    if (porCliente) {
      await supabase
        .from('assinaturas')
        .update({ asaas_subscription_id: payment.subscription })
        .eq('id', porCliente.id)
      assinaturaRow = porCliente
    }
  }

  // Último recurso: a assinatura não foi gravada no checkout (foi o que aconteceu até
  // 2026-11: a gravação falhava em silêncio). O checkout manda o id do usuário como
  // externalReference no Asaas, então dá para criar a linha aqui e liberar o acesso
  // em vez de ignorar um pagamento recebido.
  if (!assinaturaRow && UUID_RE.test(payment.externalReference ?? '') &&
      (event === 'PAYMENT_CONFIRMED' || event === 'PAYMENT_RECEIVED')) {
    const { data: criada, error } = await supabase
      .from('assinaturas')
      .upsert({
        user_id: payment.externalReference,
        plano: planoPorValor(payment.value),
        asaas_customer_id: payment.customer ?? null,
        asaas_subscription_id: payment.subscription,
        billing_type: payment.billingType === 'CREDIT_CARD' ? 'CREDIT_CARD' : 'PIX',
        status: 'pending',
        valor: payment.value ?? 0,
      }, { onConflict: 'user_id' })
      .select('id, user_id')
      .single()
    if (error) console.error('Webhook Asaas: falha ao criar assinatura pelo externalReference:', error)
    else assinaturaRow = criada
  }

  if (!assinaturaRow) {
    console.error('Webhook Asaas: assinatura não encontrada', { event, subscription: payment.subscription, customer: payment.customer })
    // Assinatura não encontrada localmente — nada a fazer, mas 200 evita
    // retentativas infinitas da Asaas.
    return NextResponse.json({ received: true })
  }

  switch (event) {
    case 'PAYMENT_CONFIRMED':
    case 'PAYMENT_RECEIVED': {
      // Próximo vencimento = cobrança em aberto mais próxima da assinatura (o nextDueDate
      // do Asaas aponta para a cobrança SEGUINTE à já gerada, um mês à frente).
      // Se ainda sobrar outra cobrança vencida, continua em atraso por ela.
      let proximoVencimento: string | null = null
      let outraVencida: { dueDate?: string; invoiceUrl?: string } | null = null
      try {
        const pagamentos = (await buscarPagamentosDaAssinatura(payment.subscription))
          .filter((p) => p.id !== payment.id && p.dueDate)
          .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!))
        outraVencida = pagamentos.find((p) => p.status === 'OVERDUE') ?? null
        proximoVencimento = pagamentos.find((p) => p.status === 'PENDING')?.dueDate ?? null
      } catch (err) {
        console.error('Erro ao buscar cobranças da assinatura Asaas:', err)
      }
      if (!proximoVencimento) {
        try {
          proximoVencimento = (await buscarAssinatura(payment.subscription)).nextDueDate ?? null
        } catch (err) {
          console.error('Erro ao buscar nextDueDate da assinatura Asaas:', err)
        }
      }

      await supabase
        .from('assinaturas')
        .update(outraVencida
          ? {
              status: 'past_due',
              vencido_desde: outraVencida.dueDate,
              link_pagamento: outraVencida.invoiceUrl ?? null,
              proximo_vencimento: proximoVencimento,
              ultimo_pagamento_em: new Date().toISOString(),
            }
          : {
              status: 'active',
              vencido_desde: null,
              link_pagamento: null,
              proximo_vencimento: proximoVencimento,
              ultimo_pagamento_em: new Date().toISOString(),
            })
        .eq('id', assinaturaRow.id)
      break
    }

    case 'PAYMENT_OVERDUE': {
      // Entra em atraso: o acesso segue por CARENCIA_DIAS a partir do vencimento
      // (lib/supabase/assinatura.ts), com faixa de aviso e link da fatura.
      // Se já estava em atraso por uma cobrança mais antiga, mantém a data dela.
      const { data: atual } = await supabase
        .from('assinaturas')
        .select('status, vencido_desde')
        .eq('id', assinaturaRow.id)
        .single()
      const manterAntiga = atual?.status === 'past_due' && atual.vencido_desde &&
        (!payment.dueDate || atual.vencido_desde <= payment.dueDate)
      await supabase
        .from('assinaturas')
        .update(manterAntiga
          ? { status: 'past_due' }
          : {
              status: 'past_due',
              vencido_desde: payment.dueDate ?? new Date().toISOString().slice(0, 10),
              link_pagamento: payment.invoiceUrl ?? null,
            })
        .eq('id', assinaturaRow.id)
      break
    }

    case 'PAYMENT_DELETED': {
      await supabase
        .from('assinaturas')
        .update({ status: 'canceled' })
        .eq('id', assinaturaRow.id)
      break
    }

    default:
      // Outros eventos (PAYMENT_CREATED, PAYMENT_REFUNDED, etc.) — no-op.
      break
  }

  return NextResponse.json({ received: true })
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Plano pelo valor cobrado (mesmos valores de app/api/asaas/checkout/route.ts).
function planoPorValor(valor: number | undefined): 'intro' | 'pro' | 'premium' {
  if (valor !== undefined && valor >= 147) return 'premium'
  if (valor !== undefined && valor >= 97) return 'pro'
  return 'intro'
}
