'use client'

import { useState } from 'react'
import { AlertTriangle, TrendingUp } from 'lucide-react'
import { calcularMargem } from '@/lib/orcamento/margem'
import { updateItemPedido } from '@/lib/supabase/pedidos'
import { formatCurrency } from '@/lib/utils'
import type { PedidoItem } from '@/types'

function paraNumero(t: string): number | null {
  const limpo = t.trim().replace(/\./g, '').replace(',', '.')
  if (limpo === '') return null
  const n = Number(limpo)
  return Number.isFinite(n) && n >= 0 ? n : null
}

// Cartão só do dono: informe o custo de cada item e veja lucro, margem e aviso de prejuízo.
export function MargemOrcamento({ itens, userId, descontoGeralPct = 0, aoAtualizar }: {
  itens: PedidoItem[]
  userId: string
  descontoGeralPct?: number
  aoAtualizar: (item: PedidoItem) => void
}) {
  const [aberto, setAberto] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const r = calcularMargem(itens, descontoGeralPct)
  if (itens.length === 0) return null

  async function salvar(item: PedidoItem, texto: string) {
    const n = paraNumero(texto)
    if (n === (item.custo_unitario ?? null)) return
    try {
      setErro(null)
      aoAtualizar(await updateItemPedido(userId, item.id, { custo_unitario: n }))
    } catch {
      setErro('Não consegui salvar o custo. O SQL da margem já foi rodado no banco?')
    }
  }

  return (
    <section className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-3 space-y-3">
      <button onClick={() => setAberto(!aberto)} className="w-full flex items-center gap-2 text-left">
        <TrendingUp className="h-5 w-5 text-emerald-600" />
        <span className="flex-1 font-semibold text-gray-900 dark:text-gray-100">Meu lucro neste orçamento</span>
        <span className="text-sm text-emerald-700 font-medium">{aberto ? 'Fechar' : 'Abrir'}</span>
      </button>

      {r.prejuizo && (
        <p className="flex items-start gap-2 rounded-xl bg-red-50 text-red-700 p-3 text-sm font-medium">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          Atenção: com esses custos você teria prejuízo de {formatCurrency(Math.abs(r.lucro))}. Revise os preços antes de enviar.
        </p>
      )}
      {!r.prejuizo && r.itensPrejuizo.length > 0 && (
        <p className="flex items-start gap-2 rounded-xl bg-amber-50 text-amber-800 p-3 text-sm">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          {r.itensPrejuizo.length === 1 ? 'Um item está' : `${r.itensPrejuizo.length} itens estão`} sendo vendido abaixo do custo.
        </p>
      )}

      {r.itensComCusto > 0 ? (
        <div className="grid grid-cols-3 gap-2 text-center text-sm">
          <div><span className="block text-xs text-gray-500">Custo</span><b>{formatCurrency(r.custo)}</b></div>
          <div><span className="block text-xs text-gray-500">Lucro</span><b className={r.lucro < 0 ? 'text-red-600' : 'text-emerald-700'}>{formatCurrency(r.lucro)}</b></div>
          <div><span className="block text-xs text-gray-500">Margem</span><b>{r.margemPct == null ? '—' : `${r.margemPct.toFixed(1).replace('.', ',')}%`}</b></div>
        </div>
      ) : (
        <p className="text-sm text-gray-500">Informe o custo dos itens para ver seu lucro. Só você enxerga isso; o cliente não vê.</p>
      )}
      {r.itensSemCusto > 0 && r.itensComCusto > 0 && (
        <p className="text-xs text-gray-500">{r.itensSemCusto} item(ns) sem custo informado ficaram fora do cálculo.</p>
      )}

      {aberto && (
        <ul className="space-y-2">
          {itens.map((i) => (
            <li key={i.id} className="flex items-center gap-2">
              <span className="flex-1 min-w-0 text-sm truncate">{i.nome_item}</span>
              <input
                defaultValue={i.custo_unitario == null ? '' : String(i.custo_unitario).replace('.', ',')}
                onBlur={(e) => salvar(i, e.target.value)}
                inputMode="decimal"
                placeholder="Custo un."
                aria-label={`Custo unitário de ${i.nome_item}`}
                className="h-10 w-28 rounded-lg border border-gray-200 dark:border-gray-600 px-2 text-right bg-white dark:bg-gray-800 dark:text-gray-100"
              />
            </li>
          ))}
        </ul>
      )}
      {erro && <p className="text-xs text-red-600">{erro}</p>}
    </section>
  )
}
