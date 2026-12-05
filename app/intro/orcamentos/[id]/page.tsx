'use client'

export const dynamic = 'force-dynamic'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, ChevronDown, Loader2, Minus, Package, Plus, Send, Trash2, UserRound, Wand2, Wrench } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import {
  addItemPedido, getPedidoComItens, recalcularTotaisPedido, removeItemPedido, updateItemPedido, updatePedido,
} from '@/lib/supabase/pedidos'
import { ConfigPix } from '@/components/orcamentos/config-pix'
import { MargemOrcamento } from '@/components/orcamentos/margem-orcamento'
import { AtalhosOrcamento } from '@/components/orcamentos/atalhos-orcamento'
import { GerarCobranca } from '@/components/orcamentos/gerar-cobranca'
import { EscolherCliente } from '@/components/orcamentos/escolher-cliente'
import { AdicionarItem, type NovoItem } from '@/components/orcamentos/adicionar-item'
import { ModelosOficio } from '@/components/orcamentos/modelos-oficio'
import { AssistenteOficios } from '@/components/orcamentos/assistente-oficios'
import { AssistenteAr } from '@/components/orcamentos/assistente-ar'
import { AssistenteEletrica } from '@/components/orcamentos/assistente-eletrica'
import { AssistenteCftv } from '@/components/orcamentos/assistente-cftv'
import { lerNumero, textoNumero } from '@/lib/orcamento/numero'
import { useToast } from '@/components/ui/toast'
import { formatCurrency } from '@/lib/utils'
import type { Cliente, Pedido, PedidoItem, TipoDesconto } from '@/types'

// Editor do orçamento do INTRO, feito para o celular: campos grandes (16px, sem zoom do iOS),
// botões de 48 a 56 px, barra de total e "Enviar" sempre visível no rodapé e salvamento automático.

function LinhaItem({ item, onMudar, onRemover }: {
  item: PedidoItem
  onMudar: (id: string, campos: { quantidade?: number; preco_unitario?: number; nome_item?: string; desconto_valor?: number }) => void
  onRemover: (id: string) => void
}) {
  const [qtd, setQtd] = useState(textoNumero(item.quantidade))
  const [preco, setPreco] = useState(textoNumero(item.preco_unitario))
  const [nome, setNome] = useState(item.nome_item)
  const [desc, setDesc] = useState(item.desconto_valor ? textoNumero(item.desconto_valor) : '')

  useEffect(() => { setQtd(textoNumero(item.quantidade)); setPreco(textoNumero(item.preco_unitario)); setNome(item.nome_item); setDesc(item.desconto_valor ? textoNumero(item.desconto_valor) : '') }, [item.quantidade, item.preco_unitario, item.nome_item, item.desconto_valor])

  function confirmarQtd(texto: string) {
    const n = lerNumero(texto)
    if (n <= 0) { setQtd(textoNumero(item.quantidade)); return }
    if (n !== item.quantidade) onMudar(item.id, { quantidade: n })
  }
  function passo(delta: number) {
    const n = Math.max(1, Math.round((lerNumero(qtd) + delta) * 1000) / 1000)
    setQtd(textoNumero(n))
    onMudar(item.id, { quantidade: n })
  }
  function confirmarPreco(texto: string) {
    const n = lerNumero(texto)
    if (n !== item.preco_unitario) onMudar(item.id, { preco_unitario: n })
  }

  function confirmarNome(texto: string) {
    const t = texto.trim()
    if (!t) { setNome(item.nome_item); return }
    if (t !== item.nome_item) onMudar(item.id, { nome_item: t })
  }
  function confirmarDesc(texto: string) {
    const n = Math.min(100, Math.max(0, lerNumero(texto)))
    if (n !== (item.desconto_valor ?? 0)) onMudar(item.id, { desconto_valor: n })
  }

  const Icone = item.tipo === 'servico' ? Wrench : Package
  return (
    <li className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-3 space-y-3">
      <div className="flex items-start gap-2">
        <span className={`mt-0.5 h-8 w-8 shrink-0 rounded-full flex items-center justify-center ${item.tipo === 'servico' ? 'bg-purple-50 text-purple-600' : 'bg-blue-50 text-blue-600'}`}>
          <Icone className="h-4 w-4" />
        </span>
        <input value={nome} onChange={(e) => setNome(e.target.value)} onBlur={(e) => confirmarNome(e.target.value)} aria-label="Nome do item" className="flex-1 min-w-0 h-10 px-2 rounded-lg border border-transparent focus:border-gray-300 font-medium text-base text-gray-900 dark:text-gray-100 bg-transparent" />
        <button onClick={() => onRemover(item.id)} aria-label="Remover item" className="h-10 w-10 -mr-1 -mt-1 flex items-center justify-center rounded-lg text-gray-400 active:text-red-500">
          <Trash2 className="h-5 w-5" />
        </button>
      </div>
      <div className="flex items-end gap-3">
        <div>
          <span className="block text-xs text-gray-500 mb-1">Quantidade</span>
          <div className="flex items-center">
            <button onClick={() => passo(-1)} aria-label="Diminuir" className="h-12 w-12 rounded-l-xl border border-gray-200 dark:border-gray-600 flex items-center justify-center text-gray-700 dark:text-gray-200 active:bg-gray-100"><Minus className="h-4 w-4" /></button>
            <input
              value={qtd}
              onChange={(e) => setQtd(e.target.value)}
              onBlur={(e) => confirmarQtd(e.target.value)}
              inputMode="decimal"
              aria-label="Quantidade"
              className="h-12 w-14 border-y border-gray-200 dark:border-gray-600 text-center text-base font-semibold bg-white dark:bg-gray-800 dark:text-gray-100"
            />
            <button onClick={() => passo(1)} aria-label="Aumentar" className="h-12 w-12 rounded-r-xl border border-gray-200 dark:border-gray-600 flex items-center justify-center text-gray-700 dark:text-gray-200 active:bg-gray-100"><Plus className="h-4 w-4" /></button>
          </div>
        </div>
        <label className="flex-1 min-w-0">
          <span className="block text-xs text-gray-500 mb-1">Valor unitário (R$)</span>
          <input
            value={preco}
            onChange={(e) => setPreco(e.target.value)}
            onBlur={(e) => confirmarPreco(e.target.value)}
            inputMode="decimal"
            placeholder="0,00"
            className="h-12 w-full px-3 rounded-xl border border-gray-200 dark:border-gray-600 text-base bg-white dark:bg-gray-800 dark:text-gray-100"
          />
        </label>
        <label className="w-20 shrink-0">
          <span className="block text-xs text-gray-500 mb-1">Desc. %</span>
          <input value={desc} onChange={(e) => setDesc(e.target.value)} onBlur={(e) => confirmarDesc(e.target.value)} inputMode="decimal" placeholder="0"
            className="h-12 w-full px-2 text-center rounded-xl border border-gray-200 dark:border-gray-600 text-base bg-white dark:bg-gray-800 dark:text-gray-100" />
        </label>
      </div>
      <p className="text-right text-sm text-gray-500">
        Subtotal <span className="font-bold text-gray-900 dark:text-gray-100">{formatCurrency(item.subtotal)}</span>
      </p>
    </li>
  )
}

export default function IntroOrcamentoEditorPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const pedidoId = params.id as string

  const [userId, setUserId] = useState('')
  const [pedido, setPedido] = useState<Pedido | null>(null)
  const [itens, setItens] = useState<PedidoItem[]>([])
  const [carregando, setCarregando] = useState(true)
  const [naoEncontrado, setNaoEncontrado] = useState(false)

  const [titulo, setTitulo] = useState('')
  const [descontoTipo, setDescontoTipo] = useState<TipoDesconto>('valor')
  const [descontoTexto, setDescontoTexto] = useState('')
  const [condicoes, setCondicoes] = useState('')
  const [garantia, setGarantia] = useState('')
  const [validade, setValidade] = useState<number | null>(15)
  const [info, setInfo] = useState('')
  const [maisAberto, setMaisAberto] = useState(false)

  const [folhaCliente, setFolhaCliente] = useState(false)
  const [folhaItem, setFolhaItem] = useState(false)
  const [folhaCalculo, setFolhaCalculo] = useState(false)
  const [folhaEletrica, setFolhaEletrica] = useState(false)
  const [folhaModelos, setFolhaModelos] = useState(false)
  const [folhaAr, setFolhaAr] = useState(false)
  const [folhaOficios, setFolhaOficios] = useState(false)
  const [salvo, setSalvo] = useState<'salvo' | 'salvando' | 'erro'>('salvo')
  const [indo, setIndo] = useState(false)

  const iniciou = useRef(false)
  const descontoCarregado = useRef({ tipo: 'valor' as TipoDesconto, valor: 0 })

  const carregar = useCallback(async () => {
    const { data } = await createClient().auth.getUser()
    if (!data.user) return
    setUserId(data.user.id)
    try {
      const r = await getPedidoComItens(data.user.id, pedidoId)
      if (!r) { setNaoEncontrado(true); return }
      setPedido(r.pedido)
      setItens(r.itens)
      setTitulo(r.pedido.titulo ?? '')
      setDescontoTipo(r.pedido.desconto_tipo)
      setDescontoTexto(r.pedido.desconto_valor ? textoNumero(r.pedido.desconto_valor) : '')
      setCondicoes(r.pedido.condicoes_pagamento ?? '')
      setGarantia(r.pedido.garantia ?? '')
      setValidade(r.pedido.validade_dias ?? null)
      setInfo(r.pedido.informacoes_adicionais ?? '')
      setMaisAberto(Boolean(r.pedido.condicoes_pagamento || r.pedido.garantia || r.pedido.informacoes_adicionais || r.pedido.desconto_valor))
      descontoCarregado.current = { tipo: r.pedido.desconto_tipo, valor: r.pedido.desconto_valor }
      iniciou.current = false
    } catch {
      toast('Não consegui abrir o orçamento', 'error')
    } finally {
      setCarregando(false)
    }
  }, [pedidoId, toast])

  useEffect(() => { carregar() }, [carregar])

  // Totais calculados na hora, para a barra de baixo nunca ficar defasada
  const totais = useMemo(() => {
    const subtotal = itens.reduce((s, i) => s + i.subtotal, 0)
    const valor = lerNumero(descontoTexto)
    const desconto = descontoTipo === 'percentual' ? subtotal * (Math.min(valor, 100) / 100) : Math.min(valor, subtotal)
    return { subtotal, desconto, total: Math.max(0, subtotal - desconto) }
  }, [itens, descontoTexto, descontoTipo])

  const descontoValor = lerNumero(descontoTexto)

  const salvarCampos = useCallback(async (): Promise<boolean> => {
    if (!pedido || !userId) return false
    setSalvo('salvando')
    try {
      await updatePedido(userId, pedido.id, {
        titulo, condicoes_pagamento: condicoes, garantia, informacoes_adicionais: info, validade_dias: validade,
        desconto_tipo: descontoTipo, desconto_valor: descontoValor,
      })
      const mudouDesconto = descontoCarregado.current.tipo !== descontoTipo || descontoCarregado.current.valor !== descontoValor
      if (mudouDesconto) {
        const atualizado = await recalcularTotaisPedido(userId, pedido.id)
        setPedido(atualizado)
        descontoCarregado.current = { tipo: descontoTipo, valor: descontoValor }
      }
      setSalvo('salvo')
      return true
    } catch {
      setSalvo('erro')
      return false
    }
  }, [pedido, userId, titulo, condicoes, garantia, info, validade, descontoTipo, descontoValor])

  // Salvamento automático: espera o usuário parar de digitar
  useEffect(() => {
    if (!pedido) return
    if (!iniciou.current) { iniciou.current = true; return }
    setSalvo('salvando')
    const t = setTimeout(() => { salvarCampos() }, 800)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [titulo, condicoes, garantia, info, validade, descontoTipo, descontoTexto])

  async function escolherCliente(c: Cliente) {
    if (!pedido) return
    try {
      const atualizado = await updatePedido(userId, pedido.id, { cliente_id: c.id })
      setPedido(atualizado)
      setFolhaCliente(false)
    } catch {
      toast('Não consegui vincular o cliente', 'error')
    }
  }

  async function adicionarItem(n: NovoItem) {
    if (!pedido) return
    try {
      const novo = await addItemPedido(userId, pedido.id, {
        tipo: n.tipo, item_id: n.item_id, nome_item: n.nome, quantidade: n.quantidade,
        preco_unitario: n.preco, desconto_tipo: 'percentual', desconto_valor: 0,
      })
      setItens((prev) => [...prev, novo])
    } catch (err) {
      console.error('Erro ao adicionar item:', err)
      toast('Não consegui adicionar o item', 'error')
      throw err
    }
  }

  async function adicionarLinhas(novos: NovoItem[]) {
    for (const n of novos) await adicionarItem(n)
  }

  async function mudarItem(id: string, campos: { quantidade?: number; preco_unitario?: number; nome_item?: string; desconto_valor?: number }) {
    try {
      const atualizado = await updateItemPedido(userId, id, campos)
      setItens((prev) => prev.map((i) => (i.id === id ? atualizado : i)))
    } catch {
      toast('Não consegui salvar a alteração', 'error')
    }
  }

  async function removerItem(id: string) {
    if (!pedido) return
    try {
      await removeItemPedido(userId, pedido.id, id)
      setItens((prev) => prev.filter((i) => i.id !== id))
    } catch {
      toast('Não consegui remover o item', 'error')
    }
  }

  async function enviar() {
    if (!pedido) return
    if (!pedido.cliente_id) { toast('Escolha o cliente antes de enviar', 'error'); return }
    if (itens.length === 0) { toast('Adicione ao menos um item', 'error'); return }
    setIndo(true)
    const ok = await salvarCampos()
    if (!ok) { toast('Não consegui salvar. Tente de novo.', 'error'); setIndo(false); return }
    router.push(`/intro/orcamentos/${pedido.id}/pdf`)
  }

  if (carregando) {
    return <div className="flex items-center justify-center py-24 text-gray-400"><Loader2 className="h-6 w-6 animate-spin mr-2" />Carregando...</div>
  }
  if (naoEncontrado || !pedido) {
    return (
      <div className="max-w-md mx-auto mt-16 text-center space-y-4">
        <p className="text-xl font-bold text-gray-900 dark:text-gray-100">Orçamento não encontrado</p>
        <Link href="/intro/orcamentos" className="inline-flex items-center justify-center h-12 px-6 rounded-xl border border-gray-200 font-medium">
          <ArrowLeft className="h-4 w-4 mr-2" />Voltar aos orçamentos
        </Link>
      </div>
    )
  }

  const cliente = pedido.clientes
  const campo = 'mt-1 w-full px-3 rounded-xl border border-gray-200 dark:border-gray-700 text-base bg-white dark:bg-gray-800 dark:text-gray-100'

  return (
    <div className="max-w-2xl mx-auto pb-44 space-y-5">
      <div className="flex items-center gap-2">
        <Link href="/intro/orcamentos" aria-label="Voltar" className="h-11 w-11 -ml-2 flex items-center justify-center rounded-full text-gray-600 active:bg-gray-100">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 truncate">Orçamento Nº {pedido.numero_sequencial}</h1>
          <p className="text-xs text-gray-500">
            {salvo === 'salvando' ? 'Salvando...' : salvo === 'erro' ? 'Não salvou. Toque em Enviar para tentar de novo.' : 'Salvo automaticamente'}
          </p>
        </div>
      </div>

      {/* Cliente */}
      <section className="space-y-2">
        <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">Cliente</h2>
        <button onClick={() => setFolhaCliente(true)}
          className="w-full text-left flex items-center gap-3 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-3 min-h-16 active:bg-gray-50">
          <span className="h-11 w-11 shrink-0 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center"><UserRound className="h-5 w-5" /></span>
          <span className="min-w-0 flex-1">
            {cliente ? (
              <>
                <span className="block font-semibold text-gray-900 dark:text-gray-100 truncate">{cliente.nome}</span>
                <span className="block text-sm text-gray-500">{cliente.telefone || 'Sem telefone'}</span>
              </>
            ) : (
              <span className="block font-semibold text-emerald-700">Escolher cliente</span>
            )}
          </span>
          {cliente && <span className="text-sm font-medium text-emerald-700">Trocar</span>}
        </button>
        <label className="block">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Assunto do orçamento (opcional)</span>
          <input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Instalação de 4 câmeras" className={`${campo} h-12`} />
        </label>
      </section>

      <MargemOrcamento itens={itens} userId={userId} descontoGeralPct={descontoTipo === 'percentual' ? lerNumero(descontoTexto) : 0}
        aoAtualizar={(atualizado) => setItens((prev) => prev.map((i) => (i.id === atualizado.id ? atualizado : i)))} />
      <ConfigPix userId={userId} />
      <GerarCobranca pedido={pedido} userId={userId} aoGerar={setPedido} />
      <AtalhosOrcamento pedidoId={pedido.id} basePath='/intro' />

      {/* Itens */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">Itens</h2>
        {itens.length === 0 ? (
          <p className="text-center text-sm text-gray-500 py-4">Nenhum item ainda.</p>
        ) : (
          <ul className="space-y-3">
            {itens.map((i) => <LinhaItem key={i.id} item={i} onMudar={mudarItem} onRemover={removerItem} />)}
          </ul>
        )}
        <button onClick={() => setFolhaItem(true)}
          className="w-full h-14 rounded-2xl border-2 border-dashed border-emerald-400 text-emerald-700 font-bold flex items-center justify-center gap-2 active:bg-emerald-50">
          <Plus className="h-5 w-5" />Adicionar item
        </button>
        <button onClick={() => setFolhaModelos(true)}
          className="w-full h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-semibold flex items-center justify-center gap-2 active:bg-gray-200">
          <Wrench className="h-5 w-5" />Modelos por ofício
        </button>
        <button onClick={() => setFolhaCalculo(true)}
          className="w-full h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-semibold flex items-center justify-center gap-2 active:bg-gray-200">
          <Wand2 className="h-5 w-5" />Calcular CFTV/alarme (opcional)
        </button>
        <button onClick={() => setFolhaEletrica(true)}
          className="w-full h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-semibold flex items-center justify-center gap-2 active:bg-gray-200">
          <Wand2 className="h-5 w-5" />Calcular elétrica (opcional)
        </button>
        <button onClick={() => setFolhaAr(true)}
          className="w-full h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-semibold flex items-center justify-center gap-2 active:bg-gray-200">
          <Wand2 className="h-5 w-5" />Calcular ar-condicionado (opcional)
        </button>
        <button onClick={() => setFolhaOficios(true)}
          className="w-full h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-semibold flex items-center justify-center gap-2 active:bg-gray-200">
          <Wand2 className="h-5 w-5" />Calcular por área: pintura, gesso, alvenaria, serralheria (opcional)
        </button>
        <button onClick={() => router.push(`/intro/orcamentos/${pedidoId}/compras`)}
          className="w-full h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-semibold flex items-center justify-center gap-2 active:bg-gray-200">
          <Package className="h-5 w-5" />Lista de compras
        </button>
      </section>

      {/* Mais detalhes */}
      <section className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl">
        <button onClick={() => setMaisAberto((a) => !a)} className="w-full flex items-center justify-between px-4 min-h-14 font-semibold text-gray-800 dark:text-gray-100">
          Desconto, pagamento e garantia
          <ChevronDown className={`h-5 w-5 text-gray-400 transition-transform ${maisAberto ? 'rotate-180' : ''}`} />
        </button>
        {maisAberto && (
          <div className="px-4 pb-4 space-y-4">
            <div>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Desconto</span>
              <div className="mt-1 flex gap-2">
                <div className="flex rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shrink-0">
                  {(['valor', 'percentual'] as const).map((t) => (
                    <button key={t} onClick={() => setDescontoTipo(t)}
                      className={`h-12 px-4 text-sm font-bold ${descontoTipo === t ? 'bg-emerald-600 text-white' : 'bg-white text-gray-600 dark:bg-gray-800 dark:text-gray-300'}`}>
                      {t === 'valor' ? 'R$' : '%'}
                    </button>
                  ))}
                </div>
                <input value={descontoTexto} onChange={(e) => setDescontoTexto(e.target.value)} inputMode="decimal" placeholder="0,00"
                  className="h-12 flex-1 min-w-0 px-3 rounded-xl border border-gray-200 dark:border-gray-700 text-base bg-white dark:bg-gray-800 dark:text-gray-100" />
              </div>
            </div>
            <label className="block">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Condições de pagamento</span>
              <textarea value={condicoes} onChange={(e) => setCondicoes(e.target.value)} rows={2} placeholder="Ex.: 50% na entrada e 50% na entrega" className={`${campo} py-3`} />
            </label>
            <div>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Validade do orçamento</span>
              <div className="mt-1 flex gap-2 overflow-x-auto">
                {([7, 15, 30, null] as const).map((d) => (
                  <button key={String(d)} onClick={() => setValidade(d)}
                    className={`h-12 px-4 shrink-0 rounded-xl border text-sm font-bold ${validade === d ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-gray-200 text-gray-600 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300'}`}>
                    {d === null ? 'Sem validade' : `${d} dias`}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-1">Depois desse prazo o cliente não consegue mais aceitar pelo link.</p>
            </div>
            <label className="block">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Garantia</span>
              <textarea value={garantia} onChange={(e) => setGarantia(e.target.value)} rows={2} placeholder="Ex.: 90 dias no serviço" className={`${campo} py-3`} />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Observações para o cliente</span>
              <textarea value={info} onChange={(e) => setInfo(e.target.value)} rows={2} className={`${campo} py-3`} />
            </label>
          </div>
        )}
      </section>

      {/* Barra fixa: total e enviar */}
      <div className="fixed bottom-0 inset-x-0 lg:left-64 z-30 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-end justify-between mb-2">
            <div className="text-xs text-gray-500">
              {totais.desconto > 0 && <p>Desconto − {formatCurrency(totais.desconto)}</p>}
              <p>{itens.length} {itens.length === 1 ? 'item' : 'itens'}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500">Total</p>
              <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 leading-none">{formatCurrency(totais.total)}</p>
            </div>
          </div>
          <button onClick={enviar} disabled={indo}
            className="w-full h-14 rounded-2xl bg-emerald-600 active:bg-emerald-700 text-white text-base font-bold flex items-center justify-center gap-2 disabled:opacity-60">
            {indo ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
            Revisar e enviar
          </button>
        </div>
      </div>

      <EscolherCliente aberta={folhaCliente} userId={userId} onFechar={() => setFolhaCliente(false)} onEscolhido={escolherCliente} />
      <ModelosOficio aberta={folhaModelos} onFechar={() => setFolhaModelos(false)} onAdicionarLinhas={adicionarLinhas} />
      <AssistenteAr aberta={folhaAr} onFechar={() => setFolhaAr(false)} onAdicionarLinhas={adicionarLinhas} />
      <AssistenteOficios aberta={folhaOficios} onFechar={() => setFolhaOficios(false)} onAdicionarLinhas={adicionarLinhas} />
      <AssistenteEletrica aberta={folhaEletrica} onFechar={() => setFolhaEletrica(false)} onAdicionarLinhas={adicionarLinhas} />
      <AssistenteCftv aberta={folhaCalculo} onFechar={() => setFolhaCalculo(false)} onAdicionarLinhas={adicionarLinhas} />
      <AdicionarItem aberta={folhaItem} userId={userId} onFechar={() => setFolhaItem(false)} onAdicionar={adicionarItem} />
    </div>
  )
}
