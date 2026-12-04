'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, Loader2, Wand2 } from 'lucide-react'
import { FolhaCelular } from '@/components/orcamentos/folha-celular'
import type { NovoItem } from '@/components/orcamentos/adicionar-item'
import { lerNumero, textoNumero } from '@/lib/orcamento/numero'
import { formatCurrency } from '@/lib/utils'
import {
  AVISO_ESTIMATIVA, CUSTOS_EXEMPLO, PADROES_ALARME, PADROES_CFTV, QUALIDADE_BITRATE, ROTULO_MATERIAL,
  calcularCftv, type ChaveMaterial, type TipoCamera,
} from '@/lib/orcamento/calculo/instalador-cftv'

const CAMPO = 'w-full h-12 px-3 rounded-xl border border-gray-200 text-base dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100'

export function Campo({ rotulo, valor, onChange, sufixo }: { rotulo: string; valor: string; onChange: (v: string) => void; sufixo?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">{rotulo}</span>
      <div className="relative mt-1">
        <input inputMode="decimal" value={valor} onChange={(e) => onChange(e.target.value)} className={CAMPO} />
        {sufixo && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">{sufixo}</span>}
      </div>
    </label>
  )
}

export function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-bold uppercase tracking-wide text-gray-500">{titulo}</h3>
      {children}
    </section>
  )
}

// Assistente OPCIONAL: só preenche linhas no orçamento. Depois de gerar, cada linha é editável.
// Os valores já preenchidos são EXEMPLOS (a validar pelo Chefe), não regra técnica nem preço real.
export function AssistenteCftv({ aberta, onFechar, onAdicionarLinhas }: {
  aberta: boolean
  onFechar: () => void
  onAdicionarLinhas: (itens: NovoItem[]) => Promise<void>
}) {
  const [tipo, setTipo] = useState<TipoCamera>('ip')
  const [qtd, setQtd] = useState('4')
  const [dist, setDist] = useState('20')
  const [folga, setFolga] = useState(String(PADROES_CFTV.folgaPct))
  const [sobra, setSobra] = useState(String(PADROES_CFTV.sobraM))
  const [qualidade, setQualidade] = useState<keyof typeof QUALIDADE_BITRATE>('media')
  const [dias, setDias] = useState(String(PADROES_CFTV.dias))
  const [horas, setHoras] = useState(String(PADROES_CFTV.horasDia))
  const [alarme, setAlarme] = useState(false)
  const [presenca, setPresenca] = useState('0')
  const [abertura, setAbertura] = useState('0')
  const [moCamera, setMoCamera] = useState('')
  const [moSensor, setMoSensor] = useState('')
  const [moMetro, setMoMetro] = useState('')
  const [desloc, setDesloc] = useState('')
  const [margem, setMargem] = useState(String(PADROES_CFTV.margemPct))
  const [custos, setCustos] = useState<Record<string, string>>(
    () => Object.fromEntries(Object.entries(CUSTOS_EXEMPLO).map(([k, v]) => [k, textoNumero(v)])),
  )
  const [verCustos, setVerCustos] = useState(false)
  const [enviando, setEnviando] = useState(false)

  const resultado = useMemo(() => {
    const n = Math.max(0, Math.min(200, Math.round(lerNumero(qtd))))
    const d = Math.max(0, lerNumero(dist))
    const custosNum: Partial<Record<ChaveMaterial, number>> = {}
    for (const [k, v] of Object.entries(custos)) custosNum[k as ChaveMaterial] = lerNumero(v)
    return calcularCftv({
      tipoCamera: tipo,
      cameras: Array.from({ length: n }, () => ({ distanciaM: d })),
      alarme: alarme
        ? { ...PADROES_ALARME, sensoresPresenca: Math.round(lerNumero(presenca)), sensoresAbertura: Math.round(lerNumero(abertura)) }
        : undefined,
      custos: custosNum,
      parametros: {
        ...PADROES_CFTV,
        folgaPct: lerNumero(folga), sobraM: lerNumero(sobra),
        bitrateMbps: QUALIDADE_BITRATE[qualidade], dias: lerNumero(dias), horasDia: lerNumero(horas),
        margemPct: lerNumero(margem),
        maoDeObra: { porCamera: lerNumero(moCamera), porSensor: lerNumero(moSensor), porMetroCabo: lerNumero(moMetro), deslocamento: lerNumero(desloc) },
      },
    })
  }, [tipo, qtd, dist, folga, sobra, qualidade, dias, horas, alarme, presenca, abertura, moCamera, moSensor, moMetro, desloc, margem, custos])

  async function adicionar() {
    if (enviando || resultado.linhas.length === 0) return
    setEnviando(true)
    try {
      await onAdicionarLinhas(resultado.linhas.map((l) => ({
        tipo: l.tipo, item_id: null,
        nome: l.unidade === 'un' ? l.descricao : `${l.descricao} (${l.unidade})`,
        quantidade: l.quantidade, preco: l.precoUnit ?? 0,
      })))
      onFechar()
    } finally {
      setEnviando(false)
    }
  }

  const chip = (ativo: boolean) =>
    `flex-1 h-12 rounded-xl font-bold border-2 ${ativo ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-gray-200 text-gray-600'}`

  return (
    <FolhaCelular aberta={aberta} titulo="Calcular instalação (CFTV e alarme)" onFechar={onFechar}>
      <div className="space-y-6">
        <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-900">
          Valores já preenchidos são <b>exemplos</b> para você corrigir. Depois de adicionar, cada linha pode ser editada.
        </p>

        <Bloco titulo="Câmeras">
          <div className="flex gap-2">
            <button className={chip(tipo === 'ip')} onClick={() => setTipo('ip')}>IP (rede)</button>
            <button className={chip(tipo === 'analogica')} onClick={() => setTipo('analogica')}>Analógica HD</button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Quantidade" valor={qtd} onChange={setQtd} />
            <Campo rotulo="Distância até o gravador" valor={dist} onChange={setDist} sufixo="m" />
            <Campo rotulo="Folga de cabo" valor={folga} onChange={setFolga} sufixo="%" />
            <Campo rotulo="Sobra nas pontas" valor={sobra} onChange={setSobra} sufixo="m" />
          </div>
        </Bloco>

        <Bloco titulo="Gravação">
          <div className="flex gap-2">
            {(['baixa', 'media', 'alta'] as const).map((q) => (
              <button key={q} className={chip(qualidade === q)} onClick={() => setQualidade(q)}>
                {q === 'media' ? 'Média' : q === 'baixa' ? 'Baixa' : 'Alta'}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Dias gravados" valor={dias} onChange={setDias} />
            <Campo rotulo="Horas por dia" valor={horas} onChange={setHoras} />
          </div>
        </Bloco>

        <Bloco titulo="Alarme (opcional)">
          <button className={chip(alarme) + ' w-full'} onClick={() => setAlarme((a) => !a)}>{alarme ? 'Com alarme' : 'Sem alarme'}</button>
          {alarme && (
            <div className="grid grid-cols-2 gap-3">
              <Campo rotulo="Sensores de presença" valor={presenca} onChange={setPresenca} />
              <Campo rotulo="Sensores de abertura" valor={abertura} onChange={setAbertura} />
            </div>
          )}
        </Bloco>

        <Bloco titulo="Mão de obra e margem">
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Por câmera" valor={moCamera} onChange={setMoCamera} sufixo="R$" />
            <Campo rotulo="Por sensor" valor={moSensor} onChange={setMoSensor} sufixo="R$" />
            <Campo rotulo="Por metro de cabo" valor={moMetro} onChange={setMoMetro} sufixo="R$" />
            <Campo rotulo="Deslocamento" valor={desloc} onChange={setDesloc} sufixo="R$" />
            <Campo rotulo="Margem sobre material" valor={margem} onChange={setMargem} sufixo="%" />
          </div>
        </Bloco>

        <section>
          <button onClick={() => setVerCustos((v) => !v)} className="w-full h-12 text-left font-semibold text-gray-800 dark:text-gray-100">
            Preços de custo (exemplo) {verCustos ? '▲' : '▼'}
          </button>
          {verCustos && (
            <div className="grid grid-cols-2 gap-3">
              {(Object.keys(ROTULO_MATERIAL) as ChaveMaterial[]).map((k) => (
                <Campo key={k} rotulo={ROTULO_MATERIAL[k].nome} valor={custos[k] ?? ''} onChange={(v) => setCustos((c) => ({ ...c, [k]: v }))} sufixo="R$" />
              ))}
            </div>
          )}
        </section>

        <Bloco titulo="Resultado">
          <ul className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
            {resultado.linhas.map((l, i) => (
              <li key={i} className="py-2 flex justify-between gap-3">
                <span className="text-gray-800 dark:text-gray-100">{l.quantidade} {l.unidade} · {l.descricao}</span>
                <span className={l.precoUnit === null ? 'text-red-600 font-semibold' : 'text-gray-600 whitespace-nowrap'}>
                  {l.precoUnit === null ? 'informe o valor' : formatCurrency(l.precoUnit * l.quantidade)}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-sm text-gray-600">
            Cabo: {resultado.resumo.caboTotalM} m · HD necessário: {Math.round(resultado.resumo.hdNecessarioGb)} GB
          </p>
          {resultado.avisos.map((a, i) => (
            <p key={i} className="flex gap-2 text-sm text-amber-800"><AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />{a}</p>
          ))}
          <p className="text-xs text-gray-500">{AVISO_ESTIMATIVA}</p>
          <p className="text-lg font-bold text-gray-900 dark:text-gray-100">Total: {formatCurrency(resultado.resumo.totalVenda)}</p>
        </Bloco>

        <button onClick={adicionar} disabled={enviando || resultado.linhas.length === 0}
          className="w-full h-14 rounded-2xl bg-emerald-600 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50">
          {enviando ? <Loader2 className="h-5 w-5 animate-spin" /> : <Wand2 className="h-5 w-5" />}
          Adicionar ao orçamento
        </button>
      </div>
    </FolhaCelular>
  )
}
