'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, Loader2, Wand2 } from 'lucide-react'
import { FolhaCelular } from '@/components/orcamentos/folha-celular'
import { Bloco, Campo } from '@/components/orcamentos/assistente-cftv'
import type { NovoItem } from '@/components/orcamentos/adicionar-item'
import { lerNumero } from '@/lib/orcamento/numero'
import { formatCurrency } from '@/lib/utils'
import { AVISO_ELETRICA, CUSTOS_ELETRICA_EXEMPLO, PADROES_ELETRICA, calcularEletrica } from '@/lib/orcamento/calculo/eletricista'

// Assistente OPCIONAL do eletricista. Tudo é exemplo NÃO validado: o Chefe revisa antes do uso real.
export function AssistenteEletrica({ aberta, onFechar, onAdicionarLinhas }: {
  aberta: boolean
  onFechar: () => void
  onAdicionarLinhas: (itens: NovoItem[]) => Promise<void>
}) {
  const [luz, setLuz] = useState('0')
  const [tug, setTug] = useState('0')
  const [tue, setTue] = useState('0')
  const [interr, setInterr] = useState('0')
  const [dist, setDist] = useState('8')
  const [perda, setPerda] = useState('10')
  const [margem, setMargem] = useState('30')
  const [moPonto, setMoPonto] = useState('')
  const [desloc, setDesloc] = useState('')
  const [enviando, setEnviando] = useState(false)

  const r = useMemo(() => calcularEletrica({
    pontosLuz: Math.round(lerNumero(luz)), tomadasUso: Math.round(lerNumero(tug)),
    tomadasEspecificas: Math.round(lerNumero(tue)), interruptores: Math.round(lerNumero(interr)),
    distanciaQuadroM: lerNumero(dist), perdaPct: lerNumero(perda), margemPct: lerNumero(margem),
    parametros: PADROES_ELETRICA, custos: CUSTOS_ELETRICA_EXEMPLO,
    maoDeObra: { porPonto: lerNumero(moPonto), deslocamento: lerNumero(desloc) },
  }), [luz, tug, tue, interr, dist, perda, margem, moPonto, desloc])

  async function adicionar() {
    if (enviando || r.linhas.length === 0) return
    setEnviando(true)
    try {
      await onAdicionarLinhas(r.linhas.map((l) => ({
        tipo: l.tipo, item_id: null, nome: l.unidade === 'un' ? l.descricao : `${l.descricao} (${l.unidade})`,
        quantidade: l.quantidade, preco: l.precoUnit ?? 0,
      })))
      onFechar()
    } finally { setEnviando(false) }
  }

  return (
    <FolhaCelular aberta={aberta} titulo="Calcular instalação elétrica" onFechar={onFechar}>
      <div className="space-y-6">
        <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-900">{AVISO_ELETRICA}</p>
        <Bloco titulo="Pontos">
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Pontos de luz" valor={luz} onChange={setLuz} />
            <Campo rotulo="Tomadas (uso geral)" valor={tug} onChange={setTug} />
            <Campo rotulo="Tomadas específicas" valor={tue} onChange={setTue} />
            <Campo rotulo="Interruptores" valor={interr} onChange={setInterr} />
            <Campo rotulo="Distância média ao quadro" valor={dist} onChange={setDist} sufixo="m" />
            <Campo rotulo="Perda de fio" valor={perda} onChange={setPerda} sufixo="%" />
          </div>
        </Bloco>
        <Bloco titulo="Mão de obra e margem">
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Por ponto" valor={moPonto} onChange={setMoPonto} sufixo="R$" />
            <Campo rotulo="Deslocamento" valor={desloc} onChange={setDesloc} sufixo="R$" />
            <Campo rotulo="Margem sobre material" valor={margem} onChange={setMargem} sufixo="%" />
          </div>
        </Bloco>
        <Bloco titulo="Resultado">
          <ul className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
            {r.linhas.map((l, i) => (
              <li key={i} className="py-2 flex justify-between gap-3">
                <span>{l.quantidade} {l.unidade} · {l.descricao}</span>
                <span className={l.precoUnit === null ? 'text-red-600 font-semibold' : 'text-gray-600 whitespace-nowrap'}>
                  {l.precoUnit === null ? 'informe o valor' : formatCurrency(l.precoUnit * l.quantidade)}
                </span>
              </li>
            ))}
          </ul>
          {r.avisos.map((a, i) => <p key={i} className="flex gap-2 text-sm text-amber-800"><AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />{a}</p>)}
          <p className="text-lg font-bold">Total: {formatCurrency(r.resumo.totalVenda)}</p>
        </Bloco>
        <button onClick={adicionar} disabled={enviando || r.linhas.length === 0}
          className="w-full h-14 rounded-2xl bg-emerald-600 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50">
          {enviando ? <Loader2 className="h-5 w-5 animate-spin" /> : <Wand2 className="h-5 w-5" />}Adicionar ao orçamento
        </button>
      </div>
    </FolhaCelular>
  )
}
