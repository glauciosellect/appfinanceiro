'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, Loader2, Wand2 } from 'lucide-react'
import { FolhaCelular } from '@/components/orcamentos/folha-celular'
import { Bloco, Campo } from '@/components/orcamentos/assistente-cftv'
import type { NovoItem } from '@/components/orcamentos/adicionar-item'
import { lerNumero, textoNumero } from '@/lib/orcamento/numero'
import { formatCurrency } from '@/lib/utils'
import { AVISO_OFICIOS, OFICIOS, calcularOficio, type ChaveOficio } from '@/lib/orcamento/calculo/oficios'

const CHAVES = Object.keys(OFICIOS) as ChaveOficio[]

// Assistente OPCIONAL por área (pintura, gesso, alvenaria, serralheria). Rendimentos de exemplo NÃO validados e
// editáveis; sem preço de exemplo.
export function AssistenteOficios({ aberta, onFechar, onAdicionarLinhas }: {
  aberta: boolean
  onFechar: () => void
  onAdicionarLinhas: (itens: NovoItem[]) => Promise<void>
}) {
  const [oficio, setOficio] = useState<ChaveOficio>('pintor')
  const [base, setBase] = useState('')
  const [demaos, setDemaos] = useState('2')
  const [perda, setPerda] = useState('10')
  const [margem, setMargem] = useState('30')
  const [mo, setMo] = useState('')
  const [desloc, setDesloc] = useState('')
  const [rend, setRend] = useState<Record<string, string>>({})
  const [custos, setCustos] = useState<Record<string, string>>({})
  const [enviando, setEnviando] = useState(false)
  const def = OFICIOS[oficio]

  const r = useMemo(() => calcularOficio({
    oficio, base: lerNumero(base), demaos: lerNumero(demaos), perdaPct: lerNumero(perda), margemPct: lerNumero(margem),
    maoDeObraPorBase: lerNumero(mo), deslocamento: lerNumero(desloc),
    rendimentos: Object.fromEntries(Object.entries(rend).filter(([, v]) => v !== '').map(([k, v]) => [k, lerNumero(v)])),
    custos: Object.fromEntries(Object.entries(custos).map(([k, v]) => [k, lerNumero(v)])),
  }), [oficio, base, demaos, perda, margem, mo, desloc, rend, custos])

  function trocar(o: ChaveOficio) { setOficio(o); setRend({}); setCustos({}) }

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
    <FolhaCelular aberta={aberta} titulo="Calcular por área" onFechar={onFechar}>
      <div className="space-y-6">
        <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-900">{AVISO_OFICIOS}</p>
        <div className="flex flex-wrap gap-2">
          {CHAVES.map((c) => (
            <button key={c} onClick={() => trocar(c)}
              className={`h-10 px-4 rounded-xl border text-sm font-bold ${oficio === c ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-gray-200 text-gray-600'}`}>
              {OFICIOS[c].nome}
            </button>
          ))}
        </div>
        <Bloco titulo="Medidas">
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo={def.baseRotulo} valor={base} onChange={setBase} sufixo={def.baseUnidade} />
            {def.usaDemaos ? <Campo rotulo="Demãos" valor={demaos} onChange={setDemaos} /> : null}
            <Campo rotulo="Perda de material" valor={perda} onChange={setPerda} sufixo="%" />
          </div>
        </Bloco>
        <Bloco titulo="Materiais: rendimento (editável) e seu custo">
          {def.materiais.map((m) => (
            <div key={m.chave} className="grid grid-cols-2 gap-3">
              <Campo rotulo={`${m.nome}: ${m.unidade} por ${def.baseUnidade}${m.porDemao ? ' por demão' : ''}`}
                valor={rend[m.chave] ?? textoNumero(m.rendimento)} onChange={(v) => setRend((p) => ({ ...p, [m.chave]: v }))} />
              <Campo rotulo={`Custo por ${m.unidade}`} valor={custos[m.chave] ?? ''} sufixo="R$" onChange={(v) => setCustos((p) => ({ ...p, [m.chave]: v }))} />
            </div>
          ))}
        </Bloco>
        <Bloco titulo="Mão de obra e margem">
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo={def.maoDeObraRotulo} valor={mo} onChange={setMo} sufixo="R$" />
            <Campo rotulo="Deslocamento" valor={desloc} onChange={setDesloc} sufixo="R$" />
            <Campo rotulo="Margem sobre material" valor={margem} onChange={setMargem} sufixo="%" />
          </div>
        </Bloco>
        <Bloco titulo="Resultado">
          <ul className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
            {r.linhas.map((l, i) => (
              <li key={i} className="py-2 flex justify-between gap-3">
                <span>{textoNumero(l.quantidade)} {l.unidade} · {l.descricao}</span>
                <span className={l.precoUnit === null ? 'text-red-600 font-semibold' : 'text-gray-600 whitespace-nowrap'}>
                  {l.precoUnit === null ? 'informe o valor' : formatCurrency(l.precoUnit * l.quantidade)}
                </span>
              </li>
            ))}
          </ul>
          {r.avisos.map((a, i) => <p key={i} className="flex gap-2 text-sm text-amber-800"><AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />{a}</p>)}
          <p className="text-lg font-bold">Total: {formatCurrency(r.totalVenda)}</p>
        </Bloco>
        <button onClick={adicionar} disabled={enviando || r.linhas.length === 0}
          className="w-full h-14 rounded-2xl bg-emerald-600 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50">
          {enviando ? <Loader2 className="h-5 w-5 animate-spin" /> : <Wand2 className="h-5 w-5" />}Adicionar ao orçamento
        </button>
      </div>
    </FolhaCelular>
  )
}
