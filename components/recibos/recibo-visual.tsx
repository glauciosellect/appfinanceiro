'use client'

import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { BadgeCheck } from 'lucide-react'
import { valorPorExtenso } from '@/lib/orcamento/extenso'
import { formatCurrency } from '@/lib/utils'
import type { ReciboPublico } from '@/lib/recibos/recibos'

const dataBR = (iso: string) => new Date(iso.slice(0, 10) + 'T00:00:00').toLocaleDateString('pt-BR')

// Recibo bonito e conferível: logo e dados da empresa, valor em destaque e por extenso,
// número único, QR Code que abre a página de verificação e assinatura do emissor.
// Sempre em papel claro (classe doc-papel), inclusive no tema escuro e na impressão.
export function ReciboVisual({ recibo, linkVerificacao }: { recibo: ReciboPublico; linkVerificacao: string }) {
  const [qr, setQr] = useState('')
  useEffect(() => {
    if (!linkVerificacao) return
    QRCode.toDataURL(linkVerificacao, { margin: 1, width: 180 }).then(setQr).catch(() => setQr(''))
  }, [linkVerificacao])

  const e = recibo.emissor
  const cancelado = Boolean(recibo.cancelado_em)
  const parcial = recibo.saldo != null && recibo.saldo > 0

  return (
    <div className="doc-papel relative bg-white text-gray-900 rounded-2xl border border-gray-200 shadow-sm overflow-hidden max-w-2xl mx-auto print:shadow-none print:border-gray-400">
      <div className="h-2 bg-emerald-600" />
      {cancelado && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="rotate-[-20deg] text-6xl font-black text-red-600/25 border-8 border-red-600/25 px-6 py-2 rounded-xl">CANCELADO</span>
        </div>
      )}
      <div className="p-6 sm:p-8 space-y-6">
        <header className="flex items-start gap-4">
          {e.logo_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={e.logo_url} alt="" className="h-16 w-16 object-contain shrink-0" />
          )}
          <div className="min-w-0 flex-1 text-sm leading-snug">
            <p className="text-lg font-bold">{e.nome || 'Empresa'}</p>
            {e.documento && <p className="text-gray-600">CNPJ/CPF: {e.documento}</p>}
            {e.endereco && <p className="text-gray-600">{e.endereco}</p>}
            {(e.telefone || e.email) && <p className="text-gray-600">{[e.telefone && `Tel.: ${e.telefone}`, e.email].filter(Boolean).join(' · ')}</p>}
          </div>
          <div className="text-right shrink-0">
            <p className="text-xs uppercase tracking-widest text-gray-500">Recibo nº</p>
            <p className="text-xl font-bold text-emerald-700">{recibo.numero}</p>
            <p className="text-xs text-gray-500">{dataBR(recibo.data_recibo)}</p>
          </div>
        </header>

        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 py-5 text-center">
          <p className="text-xs uppercase tracking-widest text-emerald-800">Valor recebido</p>
          <p className="text-4xl font-black text-emerald-700">{formatCurrency(recibo.valor)}</p>
          <p className="text-sm text-emerald-900 mt-1 px-4 first-letter:uppercase">({valorPorExtenso(recibo.valor)})</p>
        </div>

        <p className="leading-relaxed">
          Recebemos de <b>{recibo.cliente_nome}</b>{recibo.cliente_documento ? ` (CPF/CNPJ ${recibo.cliente_documento})` : ''} a quantia de{' '}
          <b>{formatCurrency(recibo.valor)}</b>{recibo.forma_pagamento ? `, por ${recibo.forma_pagamento}` : ''}
          {recibo.referente ? `, referente a ${recibo.referente}` : ''}. Damos plena e geral quitação do valor recebido.
        </p>
        {parcial && (
          <p className="text-sm rounded-xl bg-amber-50 border border-amber-200 text-amber-900 px-3 py-2">
            Pagamento parcial. Saldo restante: <b>{formatCurrency(recibo.saldo!)}</b>.
          </p>
        )}

        <div className="flex items-end justify-between gap-6 pt-2">
          <div className="flex-1 text-center">
            {recibo.assinatura && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={recibo.assinatura} alt="Assinatura do emissor" className="h-16 mx-auto object-contain" />
            )}
            <div className="border-t border-gray-700 pt-1 text-xs text-gray-700">{e.nome || 'Emissor'}</div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-gray-200 p-2">
            {qr && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt="QR Code de verificação" className="h-20 w-20" />
            )}
            <div className="text-xs text-gray-600 max-w-[9rem]">
              <p className="flex items-center gap-1 font-bold text-emerald-700"><BadgeCheck className="h-4 w-4" />Recibo verificável</p>
              <p>Aponte a câmera para conferir a autenticidade deste recibo.</p>
            </div>
          </div>
        </div>
      </div>
      <div className="bg-gray-50 border-t border-gray-100 px-6 py-2 text-[11px] text-gray-500 text-center">
        Emitido em {new Date(recibo.created_at).toLocaleString('pt-BR')} · Documento nº {recibo.numero}
      </div>
    </div>
  )
}
