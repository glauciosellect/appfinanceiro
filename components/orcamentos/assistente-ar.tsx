'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, Loader2, Plus, Trash2, Wand2 } from 'lucide-react'
import { FolhaCelular } from '@/components/orcamentos/folha-celular'
import { Bloco, Campo } from '@/components/orcamentos/assistente-cftv'
import type { NovoItem } from '@/components/orcamentos/adicionar-item'
import { lerNumero } from '@/lib/orcamento/numero'
import { formatCurrency } from '@/lib/utils'
import { AVISO_AR, ROTULO_AR, calcularArCondicionado, type ChaveAr } from '@/lib/orcamento/calculo/ar-condicionado'

// Assistente OPCIONAL de ar-condicionado split. Valores de exemplo NÃO validados; sem preço de exemplo.
export function AssistenteAr({ aberta, onFechar, onAdicionarLinhas }: {
  aberta: boolean
  onFechar: () => void
  onAdicionarLinhas: (itens: NovoItem[]) => Promise<void>
}) {
  const [equip, setEquip] = useState([{ btu: '12000', dist: '5' }])
  const [sobra, setSobra] = useState('1')
  const [perda, setPerda] = useState('10')
  const [margem, setMargem] = useState('30')
  const [moEq, setMoEq] = useState('')
  const [desloc, setDesloc] = useState('')
  const [custos, setCustos] = useState<Partial<Record<ChaveAr, string>>>({})
  const [enviando, setEnviando] = useState(false)

  const r = useMemo(() => calcularArCondicionado({
    equipamentos: equip.map((q) => ({ btu: lerNumero(q.btu), distanciaM: lerNumero(q.dist) })),
    sobraM: lerNumero(sobra), perdaPct: lerNumero(perda), incluirDisjuntor: true, incluirSuporte: true,
    custos: Object.fromEntries(Object.entries(custos).map(([k, v]) => [k, lerNumero(v ?? '')])),
    margemPct: lerNumero(margem), maoDeObra: { porEquipamento: lerNumero(moEq), deslocamento: lerNumero(desloc) },
  }), [equip, sobra, perda, margem, moEq, desloc, custos])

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
    <FolhaCelular aberta={aberta} titulo="Calcular ar-condicionado" onFechar={onFechar}>
      <div className="space-y-6">
        <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-900">{AVISO_AR}</p>
        <Bloco titulo="Equipamentos">
          {equip.map((q, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-end">
              <Campo rotulo={`BTU (${i + 1})`} valor={q.btu} onChange={(v) => setEquip((p) => p.map((x, j) => (j === i ? { ...x, btu: v } : x)))} />
              <Campo rotulo="Distância" valor={q.dist} sufixo="m" onChange={(v) => setEquip((p) => p.map((x, j) => (j === i ? { ...x, dist: v } : x)))} />
              <button aria-label="Remover equipamento" onClick={() => setEquip((p) => p.filter((_, j) => j !== i))} disabled={equip.length === 1}
                className="h-12 w-10 flex items-center justify-center text-gray-400 disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
          <button onClick={() => setEquip((p) => [...p, { btu: '12000', dist: '5' }])} className="h-11 px-4 rounded-xl border border-dashed border-emerald-400 text-emerald-700 font-semibold flex items-center gap-2">
            <Plus className="h-4 w-4" />Outro equipamento
          </button>
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Sobra por equipamento" valor={sobra} onChange={setSobra} sufixo="m" />
            <Campo rotulo="Perda de tubo" valor={perda} onChange={setPerda} sufixo="%" />
          </div>
        </Bloco>
        <Bloco titulo="Seu custo dos materiais (opcional)">
          <div className="grid grid-cols-2 gap-3">
            {(Object.keys(ROTULO_AR) as ChaveAr[]).map((k) => (
              <Campo key={k} rotulo={`${ROTULO_AR[k].nome} / ${ROTULO_AR[k].unidade}`} valor={custos[k] ?? ''} sufixo="R$"
                onChange={(v) => setCustos((p) => ({ ...p, [k]: v }))} />
            ))}
          </div>
        </Bloco>
        <Bloco titulo="Mão de obra e margem">
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Por equipamento" valor={moEq} onChange={setMoEq} sufixo="R$" />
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
