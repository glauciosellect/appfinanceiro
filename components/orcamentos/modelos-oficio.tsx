'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { FolhaCelular } from '@/components/orcamentos/folha-celular'
import type { NovoItem } from '@/components/orcamentos/adicionar-item'
import { MODELOS_OFICIO } from '@/lib/orcamento/modelos'

// Modelos prontos por ofício. Não trazem preço: depois de adicionar, o profissional informa o valor de cada linha.
export function ModelosOficio({ aberta, onFechar, onAdicionarLinhas }: {
  aberta: boolean
  onFechar: () => void
  onAdicionarLinhas: (linhas: NovoItem[]) => Promise<void>
}) {
  const [oficio, setOficio] = useState<string | null>(null)
  const [marcados, setMarcados] = useState<Record<number, boolean>>({})
  const [enviando, setEnviando] = useState(false)
  const modelo = MODELOS_OFICIO.find((o) => o.id === oficio)

  function fechar() { setOficio(null); setMarcados({}); onFechar() }

  async function adicionar() {
    if (!modelo) return
    const linhas: NovoItem[] = modelo.linhas
      .filter((_, i) => marcados[i])
      .map((l) => ({ tipo: (l.tipo === 'material' ? 'produto' : 'servico') as NovoItem['tipo'], item_id: null, nome: l.nome, quantidade: 1, preco: 0 }))
    if (linhas.length === 0) return
    setEnviando(true)
    try { await onAdicionarLinhas(linhas); fechar() } finally { setEnviando(false) }
  }

  return (
    <FolhaCelular aberta={aberta} titulo={modelo ? `Modelo: ${modelo.nome}` : 'Modelos por ofício'} onFechar={fechar}>
      {!modelo ? (
        <div className="p-4 space-y-2">
          <p className="text-sm text-gray-500">Escolha seu ofício. Os modelos não trazem preço: você informa o valor de cada linha depois.</p>
          {MODELOS_OFICIO.map((o) => (
            <button key={o.id} onClick={() => setOficio(o.id)}
              className="w-full text-left h-14 px-4 rounded-2xl border border-gray-200 dark:border-gray-700 font-semibold text-gray-800 dark:text-gray-100 active:bg-gray-50">
              {o.nome}
            </button>
          ))}
        </div>
      ) : (
        <div className="p-4 space-y-2">
          <button onClick={() => { setOficio(null); setMarcados({}) }} className="text-sm font-semibold text-emerald-700">← Trocar ofício</button>
          {modelo.linhas.map((l, i) => (
            <label key={i} className="flex items-center gap-3 min-h-12 px-3 rounded-xl border border-gray-200 dark:border-gray-700">
              <input type="checkbox" className="h-5 w-5" checked={Boolean(marcados[i])} onChange={(e) => setMarcados((p) => ({ ...p, [i]: e.target.checked }))} />
              <span className="flex-1 text-sm text-gray-800 dark:text-gray-100">{l.nome}</span>
              <span className="text-xs text-gray-400">{l.tipo === 'servico' ? 'Serviço' : 'Material'}</span>
            </label>
          ))}
          <button onClick={adicionar} disabled={enviando || !Object.values(marcados).some(Boolean)}
            className="w-full h-12 rounded-xl bg-emerald-600 text-white font-bold disabled:opacity-50 flex items-center justify-center gap-2">
            {enviando && <Loader2 className="h-4 w-4 animate-spin" />} Adicionar selecionados
          </button>
        </div>
      )}
    </FolhaCelular>
  )
}
