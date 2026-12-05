'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Ban, Copy, Loader2, MessageCircle, Plus, Printer, Receipt, Search, UserRound } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { getPedidoComItens } from '@/lib/supabase/pedidos'
import { EscolherCliente } from '@/components/orcamentos/escolher-cliente'
import { AssinaturaPad } from '@/components/orcamentos/assinatura-pad'
import { ReciboVisual } from '@/components/recibos/recibo-visual'
import { useToast } from '@/components/ui/toast'
import { abrirWhatsApp } from '@/lib/intro/vendas'
import { lerNumero, textoNumero } from '@/lib/orcamento/numero'
import { valorPorExtenso } from '@/lib/orcamento/extenso'
import { formatCurrency } from '@/lib/utils'
import {
  cancelarRecibo, carregarEmissor, criarRecibo, linkRecibo, listarRecibos, mensagemWhatsAppRecibo, type ReciboCliente,
} from '@/lib/recibos/recibos'
import type { Cliente } from '@/types'

const FORMAS = ['Pix', 'Dinheiro', 'Cartão', 'Transferência', 'Boleto']
const CHAVE_ASSINATURA = 'syncromoney-recibo-assinatura'
const campo = 'mt-1 h-12 w-full rounded-xl border border-gray-300 dark:border-gray-600 px-3 bg-white dark:bg-gray-800 dark:text-gray-100'
const hojeISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)

// Tela "Recibos" (menu esquerdo): digite ou escolha o cliente, informe o valor e envie pelo WhatsApp.
// O recibo é gravado, ganha número único e um link/QR de verificação.
export function RecibosView() {
  const { toast } = useToast()
  const params = useSearchParams()
  const pedidoParam = params.get('pedido')

  const [userId, setUserId] = useState('')
  const [lista, setLista] = useState<ReciboCliente[]>([])
  const [carregando, setCarregando] = useState(true)
  const [novo, setNovo] = useState(false)
  const [escolhendo, setEscolhendo] = useState(false)

  const [clienteId, setClienteId] = useState<string | null>(null)
  const [nome, setNome] = useState('')
  const [documento, setDocumento] = useState('')
  const [telefone, setTelefone] = useState('')
  const [valor, setValor] = useState('')
  const [forma, setForma] = useState('Pix')
  const [referente, setReferente] = useState('')
  const [data, setData] = useState(hojeISO())
  const [assinatura, setAssinatura] = useState<string | null>(null)
  const [usarAssinaturaSalva] = useState(() => { try { return typeof window !== 'undefined' && Boolean(localStorage.getItem(CHAVE_ASSINATURA)) } catch { return false } })
  const [pedido, setPedido] = useState<{ id: string; total: number; numero: string; jaRecebido: number } | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [emitido, setEmitido] = useState<ReciboCliente | null>(null)

  useEffect(() => { createClient().auth.getUser().then(({ data: d }) => { if (d.user) setUserId(d.user.id) }) }, [])

  const carregar = useCallback(() => {
    if (!userId) return Promise.resolve()
    return listarRecibos(userId)
      .then(setLista)
      .catch(() => toast('Não consegui carregar os recibos. O SQL dos recibos já foi rodado no banco?', 'error'))
      .finally(() => setCarregando(false))
  }, [userId, toast])
  useEffect(() => { void carregar() }, [carregar])

  // Vindo do orçamento: já preenchido com cliente, total e referência.
  useEffect(() => {
    if (!userId || !pedidoParam) return
    ;(async () => {
      const r = await getPedidoComItens(userId, pedidoParam).catch(() => null)
      if (!r) return
      const { pedido: p } = r
      const anteriores = (await listarRecibos(userId).catch(() => [])).filter((x) => x.pedido_id === p.id && !x.cancelado_em)
      const jaRecebido = anteriores.reduce((s, x) => s + x.valor, 0)
      setPedido({ id: p.id, total: p.total, numero: p.numero_sequencial, jaRecebido })
      setClienteId(p.cliente_id ?? null)
      setNome(p.clientes?.nome ?? ''); setDocumento(p.clientes?.cpf_cnpj ?? ''); setTelefone(p.clientes?.telefone ?? '')
      setValor(textoNumero(Math.max(0, p.total - jaRecebido)))
      setReferente(`orçamento nº ${p.numero_sequencial}${p.titulo ? ' (' + p.titulo + ')' : ''}`)
      setNovo(true)
    })()
  }, [userId, pedidoParam])


  function escolheu(c: Cliente) {
    setClienteId(c.id); setNome(c.nome); setDocumento(c.cpf_cnpj ?? ''); setTelefone(c.telefone ?? ''); setEscolhendo(false)
  }

  const v = lerNumero(valor)
  const saldo = pedido ? Math.max(0, Math.round((pedido.total - pedido.jaRecebido - v) * 100) / 100) : null

  async function emitir() {
    if (!nome.trim() || v <= 0 || salvando) return
    setSalvando(true)
    try {
      const emissor = await carregarEmissor(userId)
      let assin = assinatura
      if (!assin && usarAssinaturaSalva) { try { assin = localStorage.getItem(CHAVE_ASSINATURA) } catch { /* ignora */ } }
      if (assinatura) { try { localStorage.setItem(CHAVE_ASSINATURA, assinatura) } catch { /* ignora */ } }
      const r = await criarRecibo(userId, {
        pedido_id: pedido?.id ?? null, cliente_id: clienteId, cliente_nome: nome, cliente_documento: documento,
        valor: v, saldo, forma_pagamento: forma, referente: referente.trim(), data_recibo: data, emissor, assinatura: assin,
      })
      setEmitido(r)
      setLista((p) => [r, ...p])
    } catch {
      toast('Não consegui emitir o recibo. O SQL dos recibos já foi rodado no banco?', 'error')
    } finally { setSalvando(false) }
  }

  function enviarWhatsApp(r: ReciboCliente, tel: string) {
    abrirWhatsApp(tel, mensagemWhatsAppRecibo(r, linkRecibo(window.location.origin, r.token_publico)))
  }
  async function copiar(r: ReciboCliente) {
    try { await navigator.clipboard.writeText(linkRecibo(window.location.origin, r.token_publico)); toast('Link copiado', 'success') } catch { toast('Não consegui copiar', 'error') }
  }
  async function cancelar(r: ReciboCliente) {
    if (!confirm(`Cancelar o recibo ${r.numero}? Ele continua existindo, marcado como CANCELADO.`)) return
    try { await cancelarRecibo(userId, r.id); await carregar() } catch { toast('Não consegui cancelar', 'error') }
  }
  function novoRecibo() {
    setEmitido(null); setNovo(true); setClienteId(null); setNome(''); setDocumento(''); setTelefone(''); setValor(''); setReferente(''); setPedido(null); setAssinatura(null); setData(hojeISO())
  }

  const botao = 'h-11 px-4 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 flex items-center gap-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200'

  if (emitido) {
    const origem = typeof window === 'undefined' ? '' : window.location.origin
    const link = linkRecibo(origem, emitido.token_publico)
    return (
      <div className="p-4 space-y-4 max-w-2xl mx-auto">
        <p className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 px-3 py-2 text-sm font-medium">Recibo {emitido.numero} emitido. Envie agora para o cliente.</p>
        <ReciboVisual recibo={emitido} linkVerificacao={link} />
        <div className="flex flex-wrap gap-2">
          <button onClick={() => enviarWhatsApp(emitido, telefone)} className="h-12 px-5 rounded-2xl bg-emerald-600 text-white font-bold flex items-center gap-2">
            <MessageCircle className="h-5 w-5" />Enviar pelo WhatsApp
          </button>
          <button onClick={() => window.open(`${link}?imprimir=1`, '_blank')} className={botao}><Printer className="h-4 w-4" />Imprimir / PDF</button>
          <button onClick={() => copiar(emitido)} className={botao}><Copy className="h-4 w-4" />Copiar link</button>
          <button onClick={() => { setEmitido(null); setNovo(false) }} className={botao}>Voltar à lista</button>
        </div>
        {!telefone && <p className="text-xs text-gray-500">Este cliente não tem telefone cadastrado: o WhatsApp vai pedir para você escolher o contato.</p>}
      </div>
    )
  }

  if (novo) {
    return (
      <div className="p-4 space-y-4 max-w-xl mx-auto">
        <h1 className="flex items-center gap-2 text-xl font-bold"><Receipt className="h-6 w-6 text-emerald-600" />Novo recibo</h1>
        <div className="space-y-1">
          <span className="text-sm font-medium">Cliente</span>
          <div className="flex gap-2">
            <input value={nome} onChange={(e) => { setNome(e.target.value); setClienteId(null) }} placeholder="Digite o nome ou escolha da lista" className={campo} />
            <button onClick={() => setEscolhendo(true)} className="mt-1 h-12 px-4 rounded-xl bg-gray-100 dark:bg-gray-700 font-semibold flex items-center gap-2 shrink-0"><UserRound className="h-4 w-4" />Escolher</button>
          </div>
          {telefone && <p className="text-xs text-gray-500">WhatsApp: {telefone}</p>}
        </div>
        <label className="block text-sm font-medium">Valor recebido (R$)
          <input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" className={campo} />
        </label>
        {v > 0 && <p className="text-xs text-gray-500">{valorPorExtenso(v)}{saldo != null && saldo > 0 ? ` · saldo restante ${formatCurrency(saldo)}` : ''}</p>}
        <div className="flex flex-wrap gap-2">
          {FORMAS.map((f) => (
            <button key={f} onClick={() => setForma(f)} className={`h-10 px-3 rounded-full text-sm border ${forma === f ? 'bg-emerald-600 text-white border-emerald-600' : 'border-gray-300'}`}>{f}</button>
          ))}
        </div>
        <label className="block text-sm font-medium">Referente a
          <input value={referente} onChange={(e) => setReferente(e.target.value)} placeholder="Ex.: sinal de 50% da instalação" className={campo} />
        </label>
        <label className="block text-sm font-medium">Data
          <input type="date" value={data} onChange={(e) => setData(e.target.value)} className={campo} />
        </label>
        <div>
          <span className="text-sm font-medium">Sua assinatura (opcional)</span>
          {usarAssinaturaSalva && !assinatura && <p className="text-xs text-emerald-700">Vou usar a assinatura que você já desenhou antes. Desenhe abaixo para trocar.</p>}
          <AssinaturaPad aoMudar={setAssinatura} />
        </div>
        <div className="flex gap-2">
          <button onClick={emitir} disabled={!nome.trim() || v <= 0 || salvando} className="flex-1 h-14 rounded-2xl bg-emerald-600 text-white font-bold disabled:opacity-50">
            {salvando ? 'Emitindo…' : 'Emitir recibo'}
          </button>
          <button onClick={() => setNovo(false)} className={botao}>Cancelar</button>
        </div>
        <p className="text-xs text-gray-500">Os dados da empresa vêm do seu cadastro. O recibo ganha número único e um QR Code para o cliente conferir.</p>
        <EscolherCliente aberta={escolhendo} userId={userId} onFechar={() => setEscolhendo(false)} onEscolhido={escolheu} />
      </div>
    )
  }

  return (
    <div className="p-4 space-y-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-2">
        <h1 className="flex items-center gap-2 text-xl font-bold"><Receipt className="h-6 w-6 text-emerald-600" />Recibos</h1>
        <button onClick={novoRecibo} className="h-11 px-4 rounded-xl bg-emerald-600 text-white font-bold flex items-center gap-2"><Plus className="h-4 w-4" />Novo recibo</button>
      </div>
      {carregando ? <Loader2 className="h-6 w-6 animate-spin mx-auto" /> : lista.length === 0 ? (
        <p className="text-center text-gray-500 py-8"><Search className="h-8 w-8 mx-auto text-gray-300 mb-2" />Nenhum recibo emitido ainda.</p>
      ) : (
        <ul className="space-y-2">
          {lista.map((r) => (
            <li key={r.id} className={`rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-3 ${r.cancelado_em ? 'opacity-60' : ''}`}>
              <button onClick={() => { setEmitido(r); setTelefone('') }} className="w-full text-left">
                <p className="font-semibold">{r.cliente_nome} <span className="text-gray-400 font-normal">· {r.numero}</span>{r.cancelado_em && <span className="ml-2 text-xs font-bold text-red-600">CANCELADO</span>}</p>
                <p className="text-sm text-gray-600">{formatCurrency(r.valor)} · {r.forma_pagamento || '—'} · {new Date(r.data_recibo + 'T00:00:00').toLocaleDateString('pt-BR')}</p>
              </button>
              {!r.cancelado_em && (
                <div className="mt-2 flex gap-2">
                  <button onClick={() => enviarWhatsApp(r, '')} className="h-9 px-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm font-semibold flex items-center gap-1"><MessageCircle className="h-4 w-4" />WhatsApp</button>
                  <button onClick={() => copiar(r)} className="h-9 px-3 rounded-lg bg-gray-100 dark:bg-gray-700 text-sm font-semibold flex items-center gap-1"><Copy className="h-4 w-4" />Link</button>
                  <button onClick={() => cancelar(r)} className="h-9 px-3 rounded-lg text-red-600 text-sm font-semibold flex items-center gap-1 ml-auto"><Ban className="h-4 w-4" />Cancelar</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
