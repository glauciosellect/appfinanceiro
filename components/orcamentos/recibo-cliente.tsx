'use client'

import { useState } from 'react'
import { Receipt } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { getIntroConfig } from '@/lib/intro/config'
import { getPerfilEmpresa } from '@/lib/supabase/perfil-empresa'
import { valorPorExtenso } from '@/lib/orcamento/extenso'
import { lerNumero, textoNumero } from '@/lib/orcamento/numero'
import { formatCurrency } from '@/lib/utils'
import type { Pedido } from '@/types'

const FORMAS = ['Pix', 'Dinheiro', 'Cartão', 'Transferência', 'Boleto']
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))

// Recibo do cliente: o dono digita quanto recebeu (sinal, parcela ou total) e imprime / salva em PDF.
// Não grava nada no banco; o controle do que foi pago continua nas contas a receber.
export function ReciboCliente({ pedido, userId }: { pedido: Pedido; userId: string }) {
  const [aberto, setAberto] = useState(false)
  const [valor, setValor] = useState(textoNumero(pedido.total))
  const [forma, setForma] = useState('Pix')
  const [referente, setReferente] = useState('')
  const [data, setData] = useState(new Date().toISOString().slice(0, 10))
  const [gerando, setGerando] = useState(false)

  const v = lerNumero(valor)
  const parcial = v > 0 && v < pedido.total

  async function imprimir() {
    if (v <= 0) return
    setGerando(true)
    try {
      const [perfil, intro] = await Promise.all([getPerfilEmpresa(userId).catch(() => null), getIntroConfig(userId).catch(() => null)])
      const emitente = perfil?.nome_fantasia || perfil?.razao_social || intro?.nome_loja || 'Prestador'
      const doc = perfil?.cnpj_cpf || intro?.cnpj_cpf || ''
      const tel = perfil?.telefone || intro?.telefone || ''
      const cliente = pedido.clientes?.nome || 'Cliente'
      const dataBR = new Date(data + 'T00:00:00').toLocaleDateString('pt-BR')
      const ref = referente.trim() || `${parcial ? 'pagamento parcial' : 'pagamento'} do orçamento nº ${pedido.numero_sequencial}${pedido.titulo ? ' (' + pedido.titulo + ')' : ''}`
      const w = window.open('', '_blank')
      if (!w) return
      w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Recibo ${esc(pedido.numero_sequencial)}</title>
<style>body{font-family:Arial,sans-serif;color:#111;margin:32px}.box{border:2px solid #333;padding:24px;max-width:720px;margin:auto}
h1{text-align:center;letter-spacing:2px;margin:0 0 4px}.sub{text-align:center;color:#555;margin-bottom:20px}.v{font-size:22px;font-weight:bold;text-align:center;margin:18px 0}
p{line-height:1.5}.ass{margin-top:56px;text-align:center}.ass div{border-top:1px solid #333;display:inline-block;padding:4px 40px}</style></head><body><div class="box">
<h1>RECIBO</h1><div class="sub">Nº ${esc(pedido.numero_sequencial)} · ${esc(dataBR)}</div>
<p><b>${esc(emitente)}</b>${doc ? ' · CPF/CNPJ ' + esc(doc) : ''}${tel ? ' · Tel. ' + esc(tel) : ''}</p>
<div class="v">${esc(formatCurrency(v))}</div>
<p>Recebi de <b>${esc(cliente)}</b> a quantia de <b>${esc(formatCurrency(v))}</b> (${esc(valorPorExtenso(v))}), via ${esc(forma)}, referente a ${esc(ref)}.</p>
${parcial ? `<p>Valor total do orçamento: ${esc(formatCurrency(pedido.total))}. Saldo restante: ${esc(formatCurrency(pedido.total - v))}.</p>` : ''}
<p>Para maior clareza, firmo o presente recibo.</p>
<div class="ass"><div>${esc(emitente)}</div></div></div><script>window.onload=function(){window.print()}</script></body></html>`)
      w.document.close()
    } finally {
      setGerando(false)
    }
  }

  return (
    <>
      <button onClick={() => setAberto(true)}
        className="w-full h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-semibold flex items-center justify-center gap-2 active:bg-gray-200">
        <Receipt className="h-5 w-5" />Recibo para o cliente
      </button>
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent>
          <DialogHeader><DialogTitle>Recibo para o cliente</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <label className="block">
              <span className="text-sm font-medium">Quanto você recebeu (R$)</span>
              <input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal"
                className="mt-1 h-12 w-full rounded-xl border border-gray-300 px-3 text-base dark:bg-gray-800" />
            </label>
            {v > 0 && <p className="text-xs text-gray-500">{valorPorExtenso(v)}{parcial ? ` · saldo ${formatCurrency(pedido.total - v)}` : ''}</p>}
            <div className="flex flex-wrap gap-2">
              {FORMAS.map((f) => (
                <button key={f} onClick={() => setForma(f)}
                  className={`h-10 px-3 rounded-full text-sm border ${forma === f ? 'bg-emerald-600 text-white border-emerald-600' : 'border-gray-300'}`}>{f}</button>
              ))}
            </div>
            <label className="block">
              <span className="text-sm font-medium">Data</span>
              <input type="date" value={data} onChange={(e) => setData(e.target.value)} className="mt-1 h-12 w-full rounded-xl border border-gray-300 px-3 dark:bg-gray-800" />
            </label>
            <label className="block">
              <span className="text-sm font-medium">Referente a (opcional)</span>
              <input value={referente} onChange={(e) => setReferente(e.target.value)} placeholder="Ex.: sinal de 50% da instalação"
                className="mt-1 h-12 w-full rounded-xl border border-gray-300 px-3 dark:bg-gray-800" />
            </label>
            <button onClick={imprimir} disabled={v <= 0 || gerando}
              className="w-full h-12 rounded-2xl bg-emerald-600 text-white font-bold disabled:opacity-50">
              {gerando ? 'Preparando…' : 'Imprimir / salvar em PDF'}
            </button>
            <p className="text-xs text-gray-500">O recibo não é gravado; ele é gerado na hora. O controle do que foi pago fica nas contas a receber.</p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
