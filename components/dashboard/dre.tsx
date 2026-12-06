'use client'

// DRE gerencial por regime de caixa — apresentação compartilhada (Intro, PRO e PREMIUM).
// Não é um DRE contábil: o aviso fica sempre visível. Segue o MASTER (tokens, estados, CSV).

import { useState } from 'react'
import { ChevronDown, ChevronRight, Download, Info, SlidersHorizontal, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { baixarCsvTabela, variacaoPct } from '@/lib/dashboard/periodo'
import { type CmvReal, GRUPOS_DRE, grupoDe, pctDe, sugerirGrupo, type GrupoDre, type LinhaDre, type Mapa, type RegimeDre } from '@/lib/dashboard/dre'
import { Esqueleto, EstadoPainel } from '@/components/dashboard/padrao'

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nc-primary)]'

export function DreGerencial({ titulo = 'DRE gerencial', regime = 'caixa', aviso, linhas, moeda, rotuloAtual, rotuloAnterior, nomeCsv, carregando, erro, onTentar, ajuste }: {
  titulo?: string
  regime?: RegimeDre
  /** frase curta sobre o critério de datas desta versão */
  aviso: string
  linhas: LinhaDre[]
  moeda: (v: number) => string
  rotuloAtual: string
  rotuloAnterior: string
  nomeCsv: string
  carregando?: boolean
  erro?: string | null
  onTentar?: () => void
  /** painel opcional (ex.: ajuste de classificação das categorias) */
  ajuste?: React.ReactNode
}) {
  const [abertas, setAbertas] = useState<string[]>([])
  const receita = linhas.find((l) => l.id === 'receita')
  const base = receita?.valor ?? 0
  const semMovimento = linhas.every((l) => l.naoApurado || (l.valor === 0 && l.anterior === 0))

  function csv() {
    const out: (string | number)[][] = []
    for (const l of linhas) {
      out.push([l.rotulo, l.naoApurado ? 'não apurado' : l.valor, l.naoApurado ? '' : (pctDe(l.valor, base)?.toFixed(1).replace('.', ',') ?? ''), l.naoApurado ? 'não apurado' : l.anterior])
      for (const f of l.filhos ?? []) out.push([`   ${f.rotulo}`, f.valor, '', f.anterior])
    }
    baixarCsvTabela(nomeCsv, ['Linha', `Período atual (${rotuloAtual})`, '% da receita', `Período anterior (${rotuloAnterior})`], out)
  }

  return (
    <div className="nc-vidro rounded-2xl border border-[var(--nc-border)] p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-[var(--nc-text-primary)]">{titulo}</h3>
          <p className="mt-0.5 text-xs text-[var(--nc-text-secondary)]">{rotuloAtual} · comparado a {rotuloAnterior}</p>
        </div>
        <button onClick={csv} disabled={carregando || !!erro || semMovimento}
          className={cn('inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-lg border border-[var(--nc-border)] px-3 text-xs font-medium text-[var(--nc-text-secondary)] hover:bg-[var(--nc-surface-muted)] disabled:opacity-40', FOCO)}>
          <Download className="h-3.5 w-3.5" />CSV
        </button>
      </div>

      <div role="note" className="mt-3 flex gap-2 rounded-xl border border-[var(--nc-border)] bg-[var(--nc-surface-muted)] p-3 text-xs text-[var(--nc-text-primary)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--nc-info)]" />
        {regime === 'competencia'
          ? <p><b>DRE gerencial por competência (parcial), ainda não é um DRE contábil completo.</b> {aviso} Impostos sobre vendas, depreciação e provisões ainda não são apurados; o que não existe aparece como “não apurado”.</p>
          : <p><b>DRE gerencial por regime de caixa, não é um DRE contábil.</b> {aviso} Impostos sobre vendas e depreciação não existem nos dados deste modo; o que não existe aparece como “não apurado”.</p>}
      </div>

      {ajuste}

      <div className="mt-4">
        {carregando ? <Esqueleto className="h-72" /> : erro ? (
          <EstadoPainel tipo="erro" mensagem={erro} onTentar={onTentar} />
        ) : semMovimento ? (
          <div className="flex h-40 flex-col items-center justify-center gap-1 rounded-xl bg-[var(--nc-surface-muted)] text-center">
            <p className="text-sm font-medium text-[var(--nc-text-primary)]">Sem movimentação no período</p>
            <p className="text-xs text-[var(--nc-text-secondary)]">Tente outro período ou registre lançamentos.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[var(--nc-border)]">
            <table className="w-full min-w-[640px] text-sm">
              <caption className="sr-only">{titulo}: {rotuloAtual}, comparado a {rotuloAnterior}</caption>
              <thead className="bg-[var(--nc-surface-muted)]">
                <tr className="text-left text-xs text-[var(--nc-text-secondary)]">
                  <th scope="col" className="px-3 py-2 font-medium">Linha</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Período atual</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">% da receita</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Período anterior</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Variação</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((l) => {
                  const aberta = abertas.includes(l.id)
                  const forte = l.tipo === 'subtotal' || l.tipo === 'total'
                  const pct = l.naoApurado ? null : pctDe(l.valor, base)
                  const varia = l.naoApurado ? null : variacaoPct(l.valor, l.anterior)
                  const cor = l.tipo === 'total' ? (l.valor >= 0 ? 'var(--nc-success)' : 'var(--nc-danger)') : undefined
                  return (
                    <FragmentoLinha key={l.id}>
                      <tr className={cn('border-t border-[var(--nc-border)]', forte && 'bg-[var(--nc-surface-muted)] font-semibold', l.tipo === 'info' && 'text-[var(--nc-text-secondary)]')}>
                        <th scope="row" className="px-3 py-2 text-left font-[inherit]">
                          <div className="flex items-start gap-1.5">
                            {l.filhos && l.filhos.length > 0 ? (
                              <button onClick={() => setAbertas((a) => (aberta ? a.filter((x) => x !== l.id) : [...a, l.id]))} aria-expanded={aberta} aria-label={`${aberta ? 'Recolher' : 'Detalhar'} ${l.rotulo}`}
                                className={cn('-ml-1 mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded', FOCO)}>
                                {aberta ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                              </button>
                            ) : <span className="w-5 shrink-0" />}
                            <span>
                              {l.rotulo}
                              {l.nota && <span className="mt-0.5 block text-[11px] font-normal text-[var(--nc-text-secondary)]">{l.nota}</span>}
                            </span>
                          </div>
                        </th>
                        <td className="px-3 py-2 text-right tabular-nums align-top" style={{ color: cor }}>{l.naoApurado ? <em className="font-normal not-italic text-[var(--nc-text-secondary)]">não apurado</em> : moeda(l.valor)}</td>
                        <td className="px-3 py-2 text-right tabular-nums align-top text-[var(--nc-text-secondary)]">{pct === null ? '—' : `${pct.toFixed(1).replace('.', ',')}%`}</td>
                        <td className="px-3 py-2 text-right tabular-nums align-top text-[var(--nc-text-secondary)]">{l.naoApurado ? '—' : moeda(l.anterior)}</td>
                        <td className="px-3 py-2 text-right tabular-nums align-top text-[var(--nc-text-secondary)]">{varia === null ? '—' : `${varia > 0 ? '+' : ''}${varia.toFixed(1).replace('.', ',')}%`}</td>
                      </tr>
                      {aberta && l.filhos?.map((f) => (
                        <tr key={f.rotulo} className="border-t border-[var(--nc-border)] text-[var(--nc-text-secondary)]">
                          <td className="py-1.5 pl-10 pr-3">{f.rotulo}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums">{moeda(f.valor)}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums">{pctDe(f.valor, base) === null ? '—' : `${pctDe(f.valor, base)!.toFixed(1).replace('.', ',')}%`}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums">{moeda(f.anterior)}</td>
                          <td />
                        </tr>
                      ))}
                    </FragmentoLinha>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="mt-2 text-[11px] text-[var(--nc-text-secondary)]">Variação de um valor contra período anterior zerado não é calculada (—). Despesas maiores aparecem como aumento, que é desfavorável.</p>
    </div>
  )
}

function FragmentoLinha({ children }: { children: React.ReactNode }) { return <>{children}</> }

// ── Ajuste da classificação das categorias (PRO/PREMIUM) ──────────────
export function AjusteCategorias({ categorias, mapa, onMapa }: {
  categorias: string[]
  mapa: Mapa
  onMapa: (m: Mapa) => void
}) {
  const [aberto, setAberto] = useState(false)
  if (categorias.length === 0) return null
  const alterou = Object.keys(mapa).length > 0
  return (
    <div className="mt-3">
      <button onClick={() => setAberto((v) => !v)} aria-expanded={aberto}
        className={cn('inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-lg border border-[var(--nc-border)] px-3 text-xs font-medium text-[var(--nc-text-secondary)] hover:bg-[var(--nc-surface-muted)]', FOCO)}>
        <SlidersHorizontal className="h-3.5 w-3.5" />Ajustar classificação das categorias
      </button>
      {aberto && (
        <div className="mt-2 rounded-xl border border-[var(--nc-border)] p-3">
          <p className="mb-2 text-xs text-[var(--nc-text-secondary)]">Cada categoria de despesa entra em um bloco do DRE. O sistema sugere pelo nome; escolha outro bloco se a sugestão estiver errada. Fica salvo neste navegador (não altera o banco e não vale em outros aparelhos).</p>
          <ul className="space-y-1.5">
            {categorias.map((c) => (
              <li key={c} className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 flex-1 truncate text-sm text-[var(--nc-text-primary)]">{c}{!mapa[c] && <span className="ml-1 text-[11px] text-[var(--nc-text-secondary)]">(sugestão automática)</span>}</span>
                <select aria-label={`Bloco do DRE para ${c}`} value={grupoDe(c, mapa)}
                  onChange={(e) => {
                    const g = e.target.value as GrupoDre
                    const prox = { ...mapa }
                    if (g === sugerirGrupo(c)) delete prox[c]; else prox[c] = g
                    onMapa(prox)
                  }}
                  className={cn('min-h-11 sm:min-h-9 max-w-full rounded-lg border border-[var(--nc-border)] bg-transparent px-2 text-sm text-[var(--nc-text-primary)]', FOCO)}>
                  {GRUPOS_DRE.map((g) => <option key={g.id} value={g.id}>{g.rotulo}</option>)}
                </select>
              </li>
            ))}
          </ul>
          {alterou && (
            <button onClick={() => onMapa({})} className={cn('mt-3 inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-[var(--nc-primary)] hover:underline', FOCO)}>
              <RotateCcw className="h-3.5 w-3.5" />Voltar às sugestões automáticas
            </button>
          )}
        </div>
      )}
    </div>
  )
}

// ── PRO/PREMIUM: DRE por categorias, com mapeamento salvo no navegador ─
function lerMapa(chave: string): Mapa {
  try {
    const bruto = JSON.parse(window.localStorage.getItem(chave) ?? '{}') as Record<string, string>
    const validos = new Set(GRUPOS_DRE.map((g) => g.id))
    return Object.fromEntries(Object.entries(bruto).filter(([, g]) => validos.has(g as GrupoDre))) as Mapa
  } catch { return {} }
}

export function DrePro({ userId, receitaA, receitaP, saidasA, saidasP, compA, compP, cmv, montar, ...resto }: {
  userId: string
  /** só Premium: CMV real do PDV nos dois períodos; sem ele o custo é o que foi pago */
  cmv?: { a: number; p: number } | null
  /** dados por competência; sem eles só o regime de caixa é oferecido */
  compA?: { receita: number; saidas: { categoria: string; valor: number }[] }
  compP?: { receita: number; saidas: { categoria: string; valor: number }[] }
  receitaA: number
  receitaP: number
  saidasA: { categoria: string; valor: number }[]
  saidasP: { categoria: string; valor: number }[]
  montar: (a: { receita: number; saidas: { categoria: string; valor: number }[] }, p: { receita: number; saidas: { categoria: string; valor: number }[] }, m: Mapa, regime: RegimeDre, cmv?: CmvReal) => LinhaDre[]
  moeda: (v: number) => string
  rotuloAtual: string
  rotuloAnterior: string
  nomeCsv: string
  carregando?: boolean
  erro?: string | null
  onTentar?: () => void
}) {
  const chave = `syncromoney:dre-mapa:v1:${userId}`
  const [mapa, setMapa] = useState<Mapa>(() => (typeof window === 'undefined' ? {} : lerMapa(chave)))
  function salvar(m: Mapa) {
    setMapa(m)
    try { window.localStorage.setItem(chave, JSON.stringify(m)) } catch { /* sem armazenamento: vale só nesta sessão */ }
  }
  const temComp = !!compA && !!compP
  const [custoPago, setCustoPago] = useState(false)
  const [regime, setRegime] = useState<RegimeDre>('competencia')
  const r: RegimeDre = temComp ? regime : 'caixa'
  const a = r === 'competencia' ? compA! : { receita: receitaA, saidas: saidasA }
  const p = r === 'competencia' ? compP! : { receita: receitaP, saidas: saidasP }
  const categorias = [...new Set([...a.saidas, ...p.saidas].map((s) => s.categoria))].sort((x, y) => x.localeCompare(y, 'pt-BR'))
  const seletor = temComp && (
    <div role="group" aria-label="Regime do DRE" className="mt-3 inline-flex rounded-lg border border-[var(--nc-border)] p-0.5 text-xs">
      {(['competencia', 'caixa'] as const).map((x) => (
        <button key={x} onClick={() => setRegime(x)} aria-pressed={r === x}
          className={cn('min-h-11 sm:min-h-8 rounded-md px-3 font-medium', FOCO, r === x ? 'bg-[var(--nc-primary)] text-white' : 'text-[var(--nc-text-secondary)] hover:bg-[var(--nc-surface-muted)]')}>
          {x === 'competencia' ? 'Competência' : 'Caixa'}
        </button>
      ))}
    </div>
  )
  return (
    <DreGerencial {...resto} regime={r}
      aviso={r === 'competencia' ? 'Receita e despesas pela data de competência (quando a venda ou o custo ocorreu), agrupadas por categoria, mesmo sem pagamento.' : 'Receita pela data do recebimento e despesas pela data do pagamento, agrupadas por categoria.'}
      linhas={montar(a, p, mapa, r, cmv ? { a: cmv.a, p: cmv.p, usar: !custoPago } : undefined)}
      ajuste={<>{seletor}{cmv && (
        <div role="group" aria-label="Base do custo" className="mt-3 ml-2 inline-flex rounded-lg border border-[var(--nc-border)] p-0.5 text-xs">
          {([false, true] as const).map((x) => (
            <button key={String(x)} onClick={() => setCustoPago(x)} aria-pressed={custoPago === x}
              className={cn('min-h-11 sm:min-h-8 rounded-md px-3 font-medium', FOCO, custoPago === x ? 'bg-[var(--nc-primary)] text-white' : 'text-[var(--nc-text-secondary)] hover:bg-[var(--nc-surface-muted)]')}>
              {x ? 'Custo pago' : 'CMV real'}
            </button>
          ))}
        </div>
      )}<AjusteCategorias categorias={categorias} mapa={mapa} onMapa={salvar} /></>} />
  )
}
