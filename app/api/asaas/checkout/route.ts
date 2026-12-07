import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import {
  AsaasError,
  atualizarClienteAsaas,
  buscarClienteAsaasPorReferencia,
  criarClienteAsaas,
  criarCheckoutAssinatura,
  criarAssinaturaPix,
  buscarPagamentosDaAssinatura,
  buscarQrCodePix,
  cancelarAssinatura,
  listarAssinaturasDoCliente,
} from '@/lib/asaas'

// A tabela `assinaturas` só aceita escrita pela service role (RLS só libera SELECT
// ao próprio usuário). Gravar com o client do usuário falhava em silêncio: a linha
// nunca era criada, o webhook não achava a assinatura e o pagamento não liberava o acesso.
function getSupabaseAdmin() {
  return createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )
}

const VALORES: Record<'intro' | 'pro' | 'premium', number> = {
  intro: 57.9,
  pro: 97.0,
  premium: 147.0,
}

const NOMES: Record<'intro' | 'pro' | 'premium', string> = {
  intro: 'SyncroMoney INTRO',
  pro: 'SyncroMoney PRO',
  premium: 'SyncroMoney PREMIUM',
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const { plano, metodoPagamento, cpfCnpj, nome, telefone, endereco } = await req.json()

    if (plano !== 'intro' && plano !== 'pro' && plano !== 'premium') {
      return NextResponse.json({ error: 'plano inválido' }, { status: 400 })
    }
    if (metodoPagamento !== 'PIX' && metodoPagamento !== 'CREDIT_CARD') {
      return NextResponse.json({ error: 'metodoPagamento inválido' }, { status: 400 })
    }
    if (!cpfCnpj || typeof cpfCnpj !== 'string' || cpfCnpj.trim().length < 11) {
      return NextResponse.json({ error: 'CPF/CNPJ obrigatório' }, { status: 400 })
    }

    const telefoneDigitos = typeof telefone === 'string' ? telefone.replace(/\D/g, '') : ''
    if (telefoneDigitos.length < 10 || telefoneDigitos.length > 11) {
      return NextResponse.json({ error: 'Telefone obrigatório: informe com DDD (ex.: 32 99999-9999)' }, { status: 400 })
    }

    // Endereço (exigido pelo Asaas para o checkout de cartão)
    const cepDigitos = typeof endereco?.cep === 'string' ? endereco.cep.replace(/\D/g, '') : ''
    const logradouro = typeof endereco?.logradouro === 'string' ? endereco.logradouro.trim() : ''
    const numeroEnd = typeof endereco?.numero === 'string' ? endereco.numero.trim() : ''
    if (cepDigitos.length !== 8 || !logradouro || !numeroEnd) {
      return NextResponse.json({ error: 'Endereço obrigatório: informe CEP, rua e número' }, { status: 400 })
    }
    const enderecoAsaas = {
      cep: cepDigitos,
      logradouro: logradouro.slice(0, 100),
      numero: numeroEnd.slice(0, 10),
      bairro: typeof endereco?.bairro === 'string' ? endereco.bairro.trim().slice(0, 60) : undefined,
      complemento: typeof endereco?.complemento === 'string' ? endereco.complemento.trim().slice(0, 40) : undefined,
    }

    const admin = getSupabaseAdmin()

    const { data: existente } = await admin
      .from('assinaturas')
      .select('asaas_customer_id, asaas_subscription_id, plano, status')
      .eq('user_id', user.id)
      .maybeSingle()

    let customerId = existente?.asaas_customer_id as string | undefined

    const ativa = existente?.status === 'active'
    if (ativa && existente.plano === plano) {
      return NextResponse.json({ error: 'Você já tem esta assinatura ativa.' }, { status: 400 })
    }

    const nomeCliente = nome && typeof nome === 'string' && nome.trim() ? nome.trim() : (user.email ?? 'Cliente SyncroMoney')

    // Reaproveita o cliente do Asaas de tentativas anteriores (evita duplicar a cada tentativa)
    if (!customerId) {
      customerId = (await buscarClienteAsaasPorReferencia(user.id))?.id
    }

    if (!customerId) {
      const customer = await criarClienteAsaas({
        name: nomeCliente,
        cpfCnpj: cpfCnpj.replace(/\D/g, ''),
        email: user.email,
        telefone: telefoneDigitos,
        endereco: enderecoAsaas,
        externalReference: user.id,
      })
      customerId = customer.id
    } else {
      // Cliente já existente: garante telefone e nome atuais (exigidos pelo checkout de cartão)
      try {
        await atualizarClienteAsaas(customerId, { name: nomeCliente, email: user.email ?? undefined, telefone: telefoneDigitos, endereco: enderecoAsaas })
      } catch (err) {
        console.error('Falha ao atualizar cliente no Asaas:', err)
      }
    }

    const value = VALORES[plano as 'intro' | 'pro' | 'premium']
    const description = `Assinatura ${NOMES[plano as 'intro' | 'pro' | 'premium']}`
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

    // Troca de plano de quem está em dia: a assinatura atual (acesso, plano e cobrança)
    // fica intacta até a nova ser PAGA — aí o webhook troca o plano e cancela a antiga.
    // Aqui só cancelamos tentativas anteriores que não foram pagas (evita cobrar em dobro).
    const manter = ativa ? existente.asaas_subscription_id : null
    const antigas = (await listarAssinaturasDoCliente(customerId)).filter((s) => s.id !== manter)
    // Quem está em atraso continua contando a carência até pagar a nova.
    const statusPendente = existente?.status === 'past_due' ? 'past_due' : 'pending'

    if (metodoPagamento === 'CREDIT_CARD') {
      const checkout = await criarCheckoutAssinatura({
        customerId,
        value,
        name: NOMES[plano as 'intro' | 'pro' | 'premium'],
        description,
        successUrl: `${appUrl}${plano === 'intro' ? '/intro' : '/dashboard'}?assinatura=sucesso`,
        cancelUrl: `${appUrl}/assinar?cancelado=true`,
      })

      if (!ativa) {
        await salvarAssinatura(admin, {
          user_id: user.id,
          plano,
          asaas_customer_id: customerId,
          asaas_subscription_id: null,
          billing_type: 'CREDIT_CARD',
          status: statusPendente,
          valor: value,
        })
      }
      await cancelarTentativas(antigas)

      return NextResponse.json({ link: checkout.link })
    }

    // PIX
    const subscription = await criarAssinaturaPix({
      customerId,
      value,
      description,
      externalReference: user.id,
    })

    if (!ativa) {
      await salvarAssinatura(admin, {
        user_id: user.id,
        plano,
        asaas_customer_id: customerId,
        asaas_subscription_id: subscription.id,
        billing_type: 'PIX',
        status: statusPendente,
        valor: value,
      })
    }
    await cancelarTentativas(antigas)

    const pagamentos = await buscarPagamentosDaAssinatura(subscription.id)
    const primeiroPagamento = pagamentos[0]

    if (!primeiroPagamento) {
      return NextResponse.json({ error: 'Não foi possível gerar a cobrança PIX' }, { status: 500 })
    }

    const qrCode = await buscarQrCodePix(primeiroPagamento.id)

    return NextResponse.json({
      qrCodeBase64: qrCode.encodedImage,
      payload: qrCode.payload,
      expirationDate: qrCode.expirationDate,
    })
  } catch (err) {
    console.error('Asaas checkout error:', err)
    // Recusa por dado inválido (ex.: CPF/CNPJ): o Asaas explica o motivo em português, e o cliente pode corrigir
    if (err instanceof AsaasError && err.status === 400) {
      return NextResponse.json({ error: err.message }, { status: 400 })
    }
    return NextResponse.json({ error: 'Erro ao criar pagamento' }, { status: 500 })
  }
}

async function cancelarTentativas(assinaturas: { id: string }[]) {
  for (const s of assinaturas) {
    try {
      await cancelarAssinatura(s.id)
    } catch (err) {
      console.error('Falha ao cancelar assinatura anterior no Asaas:', s.id, err)
    }
  }
}

async function salvarAssinatura(
  admin: ReturnType<typeof getSupabaseAdmin>,
  dados: Record<string, unknown>
) {
  const { error } = await admin.from('assinaturas').upsert(dados, { onConflict: 'user_id' })
  if (error) {
    // Sem esta linha o webhook não consegue liberar o acesso após o pagamento:
    // melhor falhar agora (antes de mostrar o PIX) do que cobrar sem liberar.
    throw new Error(`Falha ao gravar assinatura: ${error.message}`)
  }
}
