'use client'

import { useState } from 'react'
import { Banknote, CheckCircle2, Loader2 } from 'lucide-react'
import { createContaReceber } from '@/lib/supabase/contas-receber'
import { updatePedido } from '@/lib/supabase/pedidos'
import { lerNumero } from '@/lib/orcamento/numero'
import { useToast } from '@/components/ui/toast'
import { formatCurrency } from '@/lib/utils'
import type { Pedido } from '@/types'

// Orçamento aceito vira conta a receber: sinal (entrada) + parcelas. Só aparece depois do aceite do cliente.
export function GerarCobranca({ pedido, userId, aoGerar }: { pedido: Pedido; userId: string; aoGerar: (p: Pedido) => void }) {
  const { toast } = useToast()
  const [sinal, setSinal] = useState('')
  const [parcelas, setParcelas] = useState(1)
  const [primeira, setPrimeira] = useState(() => new Date().toISOString().slice(0, 10))
  const [gerando, setGerando] = useState(false)

  if (!pedido.aceito_em) return null

  if (pedido.conta_receber_id) {
    return (
      <section className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
        <CheckCircle2 className="h-5 w-5 shrink-0" />
        Cobrança gerada. Acompanhe em Contas a receber.
      </section>
    )
  }

  const valorSinal = lerNumero(sinal)
  const sinalInvalido = valorSinal >= pedido.total
  const restante = Math.max(0, pedido.total - valorSinal)

  async function gerar() {
    if (pedido.total <= 0) { toast('O orçamento está sem valor', 'error'); return }
    setGerando(true)
    try {
      const conta = await createContaReceber(userId, {
        cliente_id: pedido.cliente_id,
        descricao: `Orçamento Nº ${pedido.numero_sequencial}${pedido.titulo ? ` - ${pedido.titulo}` : ''}`,
        valor_total: pedido.total,
        valor_entrada: valorSinal,
        num_parcelas: parcelas,
        juros_percentual: 0,
        multa_percentual: 0,
        desconto_valor: 0,
        data_primeira_parcela: primeira,
        observacoes: 'Gerado a partir de orçamento aceito pelo cliente',
      })
      const atualizado = await updatePedido(userId, pedido.id, { conta_receber_id: conta.id })
      aoGerar(atualizado)
      toast('Cobrança criada em Contas a receber', 'success')
    } catch {
      toast('Não consegui gerar a cobrança', 'error')
    } finally {
      setGerando(false)
    }
  }

  return (
    <section className="rounded-2xl border border-emerald-200 bg-white dark:bg-gray-800 p-4 space-y-3">
      <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
        <Banknote className="h-5 w-5 text-emerald-600" /> Cliente aceitou: gerar cobrança
      </div>
      {pedido.assinatura_cliente && (
        <div className="rounded-xl border border-gray-100 p-2 bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pedido.assinatura_cliente} alt="Assinatura do cliente" className="h-16 mx-auto" />
          <p className="text-center text-xs text-gray-500">{pedido.assinatura_nome ? `Assinado por ${pedido.assinatura_nome}` : 'Assinatura do cliente'}</p>
        </div>
      )}
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Sinal / entrada (opcional)
        <input value={sinal} onChange={(e) => setSinal(e.target.value)} inputMode="decimal" placeholder="0,00"
          className="mt-1 w-full h-12 px-3 rounded-xl border border-gray-200 text-base bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Parcelas do restante
          <input type="number" min={1} max={24} value={parcelas} onChange={(e) => setParcelas(Math.max(1, Math.min(24, Number(e.target.value) || 1)))}
            className="mt-1 w-full h-12 px-3 rounded-xl border border-gray-200 text-base bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" />
        </label>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">1º vencimento
          <input type="date" value={primeira} onChange={(e) => setPrimeira(e.target.value)}
            className="mt-1 w-full h-12 px-3 rounded-xl border border-gray-200 text-base bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" />
        </label>
      </div>
      <p className="text-xs text-gray-500">Total {formatCurrency(pedido.total)}: sinal {formatCurrency(valorSinal)} + restante {formatCurrency(restante)} em {parcelas}x.</p>
      {sinalInvalido && <p className="text-xs text-red-600">O sinal precisa ser menor que o total. Para receber tudo de uma vez, deixe o sinal em branco e use 1 parcela.</p>}
      <button onClick={gerar} disabled={gerando || sinalInvalido}
        className="w-full h-12 rounded-xl bg-emerald-600 text-white font-bold disabled:opacity-60 flex items-center justify-center gap-2">
        {gerando && <Loader2 className="h-4 w-4 animate-spin" />} Gerar conta a receber
      </button>
    </section>
  )
}
