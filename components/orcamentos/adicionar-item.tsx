'use client'

import { useEffect, useMemo, useState } from 'react'
import { Check, Loader2, Package, Plus, Search, Wrench } from 'lucide-react'
import { FolhaCelular } from '@/components/orcamentos/folha-celular'
import { getProdutosFiscaisParaCatalogo } from '@/lib/supabase/produtos'
import { createServico, getServicos } from '@/lib/supabase/servicos'
import { lerNumero } from '@/lib/orcamento/numero'
import { formatCurrency } from '@/lib/utils'
import { useToast } from '@/components/ui/toast'
import type { TipoItemPedido } from '@/types'

// No orçamento do INTRO um item é "Serviço" ou "Material". Itens guardados no catálogo vão para a
// tabela `servicos`; os que são material levam este marcador em `detalhes` para voltarem como material.
export const MARCADOR_MATERIAL = 'Material'

export interface NovoItem {
  tipo: TipoItemPedido
  item_id: string | null
  nome: string
  quantidade: number
  preco: number
}

interface ItemCatalogo { id: string; nome: string; preco: number; tipo: TipoItemPedido }

export function AdicionarItem({ aberta, userId, onFechar, onAdicionar }: {
  aberta: boolean
  userId: string
  onFechar: () => void
  onAdicionar: (item: NovoItem) => Promise<void>
}) {
  const { toast } = useToast()
  const [aba, setAba] = useState<'catalogo' | 'digitar'>('catalogo')
  const [catalogo, setCatalogo] = useState<ItemCatalogo[]>([])
  const [carregando, setCarregando] = useState(false)
  const [busca, setBusca] = useState('')
  const [adicionados, setAdicionados] = useState<Record<string, number>>({})
  const [enviando, setEnviando] = useState(false)

  // Digitar
  const [descricao, setDescricao] = useState('')
  const [tipo, setTipo] = useState<TipoItemPedido>('servico')
  const [quantidade, setQuantidade] = useState('1')
  const [valor, setValor] = useState('')
  const [guardar, setGuardar] = useState(true)

  useEffect(() => {
    if (!aberta || !userId) return
    setAba('catalogo'); setBusca(''); setAdicionados({})
    setDescricao(''); setQuantidade('1'); setValor(''); setTipo('servico'); setGuardar(true)
    setCarregando(true)
    Promise.all([getProdutosFiscaisParaCatalogo(userId), getServicos(userId, { ativo: true })])
      .then(([produtos, servicos]) => {
        const itens: ItemCatalogo[] = [
          ...servicos.map((s) => ({
            id: s.id, nome: s.nome, preco: s.preco_unitario,
            tipo: (s.detalhes === MARCADOR_MATERIAL ? 'produto' : 'servico') as TipoItemPedido,
          })),
          ...produtos.map((p) => ({ id: p.id, nome: p.nome, preco: p.preco, tipo: 'produto' as TipoItemPedido })),
        ]
        setCatalogo(itens)
      })
      .catch(() => toast('Não consegui carregar seu catálogo', 'error'))
      .finally(() => setCarregando(false))
  }, [aberta, userId, toast])

  const lista = useMemo(() => {
    const b = busca.trim().toLowerCase()
    return b ? catalogo.filter((i) => i.nome.toLowerCase().includes(b)) : catalogo
  }, [catalogo, busca])

  async function tocar(i: ItemCatalogo) {
    if (enviando) return
    setEnviando(true)
    try {
      await onAdicionar({ tipo: i.tipo, item_id: i.id, nome: i.nome, quantidade: 1, preco: i.preco })
      setAdicionados((a) => ({ ...a, [i.id]: (a[i.id] ?? 0) + 1 }))
    } finally {
      setEnviando(false)
    }
  }

  async function adicionarDigitado() {
    const nome = descricao.trim()
    const qtd = lerNumero(quantidade)
    const preco = lerNumero(valor)
    if (nome.length < 2) { toast('Digite a descrição do item', 'error'); return }
    if (qtd <= 0) { toast('A quantidade precisa ser maior que zero', 'error'); return }
    setEnviando(true)
    try {
      let itemId: string | null = null
      if (guardar) {
        try {
          const s = await createServico(userId, {
            nome, unidade_medida: 'un', preco_custo: 0, preco_unitario: preco,
            detalhes: tipo === 'produto' ? MARCADOR_MATERIAL : undefined,
          })
          itemId = s.id
        } catch {
          toast('Item adicionado, mas não consegui guardar no catálogo', 'error')
        }
      }
      await onAdicionar({ tipo, item_id: itemId, nome, quantidade: qtd, preco })
      toast('Item adicionado', 'success')
      setDescricao(''); setQuantidade('1'); setValor('')
    } finally {
      setEnviando(false)
    }
  }

  const abaClasse = (a: 'catalogo' | 'digitar') =>
    `flex-1 h-12 rounded-xl text-sm font-bold transition-colors ${aba === a ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'}`

  return (
    <FolhaCelular aberta={aberta} titulo="Adicionar item" onFechar={onFechar}>
      <div className="flex gap-2 mb-4">
        <button className={abaClasse('catalogo')} onClick={() => setAba('catalogo')}>Meus itens</button>
        <button className={abaClasse('digitar')} onClick={() => setAba('digitar')}>Digitar</button>
      </div>

      {aba === 'catalogo' ? (
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar item"
              className="w-full h-12 pl-10 pr-3 rounded-xl border border-gray-200 text-base dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" />
          </div>
          {carregando ? (
            <div className="flex justify-center py-8 text-gray-400"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : lista.length === 0 ? (
            <div className="text-center py-6 text-sm text-gray-500">
              <p>{catalogo.length === 0 ? 'Seu catálogo está vazio.' : 'Nada encontrado.'}</p>
              <button onClick={() => { setDescricao(busca); setAba('digitar') }} className="mt-2 font-bold text-emerald-700">
                Digitar um item novo
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {lista.map((i) => (
                <li key={`${i.tipo}-${i.id}`}>
                  <button onClick={() => tocar(i)} disabled={enviando}
                    className="w-full text-left flex items-center gap-3 py-3 min-h-14 active:bg-gray-50 dark:active:bg-gray-800">
                    <span className={`h-10 w-10 shrink-0 rounded-full flex items-center justify-center ${i.tipo === 'servico' ? 'bg-purple-50 text-purple-600' : 'bg-blue-50 text-blue-600'}`}>
                      {i.tipo === 'servico' ? <Wrench className="h-5 w-5" /> : <Package className="h-5 w-5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-gray-900 dark:text-gray-100 truncate">{i.nome}</span>
                      <span className="block text-sm text-gray-500">{i.preco > 0 ? formatCurrency(i.preco) : 'Sem preço'}</span>
                    </span>
                    {adicionados[i.id] ? (
                      <span className="shrink-0 inline-flex items-center gap-1 text-emerald-600 text-sm font-bold"><Check className="h-4 w-4" />×{adicionados[i.id]}</span>
                    ) : (
                      <Plus className="h-5 w-5 text-gray-400 shrink-0" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button onClick={onFechar} className="w-full h-14 rounded-2xl bg-emerald-600 text-white font-bold text-base">Concluir</button>
        </div>
      ) : (
        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Descrição</span>
            <input value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Ex.: Câmera bullet 2MP"
              className="mt-1 w-full h-12 px-3 rounded-xl border border-gray-200 text-base dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(['servico', 'produto'] as const).map((t) => (
              <button key={t} onClick={() => setTipo(t)}
                className={`h-12 rounded-xl text-sm font-bold border ${tipo === t ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'bg-white border-gray-200 text-gray-600 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300'}`}>
                {t === 'servico' ? 'Serviço' : 'Material'}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Quantidade</span>
              <input value={quantidade} onChange={(e) => setQuantidade(e.target.value)} inputMode="decimal"
                className="mt-1 w-full h-12 px-3 rounded-xl border border-gray-200 text-base dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Valor unitário (R$)</span>
              <input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" placeholder="0,00"
                className="mt-1 w-full h-12 px-3 rounded-xl border border-gray-200 text-base dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" />
            </label>
          </div>
          <label className="flex items-center gap-3 min-h-12">
            <input type="checkbox" checked={guardar} onChange={(e) => setGuardar(e.target.checked)} className="h-6 w-6 accent-emerald-600" />
            <span className="text-sm text-gray-700 dark:text-gray-300">Guardar nos meus itens para usar de novo</span>
          </label>
          <button onClick={adicionarDigitado} disabled={enviando}
            className="w-full h-14 rounded-2xl bg-emerald-600 text-white font-bold text-base disabled:opacity-60 flex items-center justify-center gap-2">
            {enviando && <Loader2 className="h-5 w-5 animate-spin" />}Adicionar ao orçamento
          </button>
        </div>
      )}
    </FolhaCelular>
  )
}
