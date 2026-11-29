'use client'

// Dashboard Padrão NuClick — componentes compartilhados entre os produtos.
// Estrutura: título + período · AGORA (tempo real) · RESUMO DO PERÍODO
// (cards com variação e minigráfico) · ANÁLISE (gráficos). Cor de destaque: verde.

import { useState, type ComponentType, type ReactNode } from 'react'
import Link from 'next/link'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { Calendar, Download, RefreshCw, Table2, TrendingUp, TrendingDown, Minus, Info } from 'lucide-react'
import { cn } from '@/lib/utils'
import { baixarCsvTabela, variacaoPct, type PeriodoEscolha, type PeriodoPreset } from '@/lib/dashboard/periodo'

type Icone = ComponentType<{ className?: string }>
export type Tom = 'verde' | 'ambar' | 'vermelho' | 'azul' | 'roxo'

const TOM: Record<Tom, { borda: string; icone: string; fundo: string; linha: string }> = {
  verde:    { borda: 'bg-emerald-500', icone: 'text-emerald-600', fundo: 'bg-emerald-50 dark:!bg-emerald-500/15', linha: '#10b981' },
  ambar:    { borda: 'bg-amber-500',   icone: 'text-amber-600',   fundo: 'bg-amber-50 dark:!bg-amber-500/15',   linha: '#f59e0b' },
  vermelho: { borda: 'bg-red-500',     icone: 'text-red-600',     fundo: 'bg-red-50 dark:!bg-red-500/15',     linha: '#ef4444' },
  azul:     { borda: 'bg-blue-500',    icone: 'text-blue-600',    fundo: 'bg-blue-50 dark:!bg-blue-500/15',    linha: '#3b82f6' },
  roxo:     { borda: 'bg-purple-500',  icone: 'text-purple-600',  fundo: 'bg-purple-50 dark:!bg-purple-500/15',  linha: '#8b5cf6' },
}

// ── Título, período e ações ───────────────────────────────────────────
const PRESETS: PeriodoPreset[] = [7, 30, 60, 90]

export function DashTitulo({
  titulo = 'Dashboard', subtitulo, periodo, onPeriodo, atualizadoEm, onAtualizar, atualizando, onExportar,
}: {
  titulo?: string
  subtitulo: string
  periodo: PeriodoEscolha
  onPeriodo: (p: PeriodoEscolha) => void
  atualizadoEm: Date | null
  onAtualizar: () => void
  atualizando?: boolean
  onExportar: () => void
}) {
  const [aberto, setAberto] = useState(false)
  const [ini, setIni] = useState('')
  const [fim, setFim] = useState('')
  const hora = atualizadoEm?.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{titulo}</h1>
        <p className="text-sm text-gray-500 mt-0.5">{subtitulo}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span className="text-gray-500">{hora ? `Atualizado às ${hora}` : 'Carregando…'}</span>
          <button onClick={onAtualizar} className="inline-flex items-center gap-1 font-medium text-emerald-600 hover:text-emerald-700">
            <RefreshCw className={cn('h-3 w-3', atualizando && 'animate-spin')} />Atualizar
          </button>
          <button onClick={onExportar} className="inline-flex items-center gap-1 font-medium text-emerald-600 hover:text-emerald-700">
            <Download className="h-3 w-3" />Exportar resumo (CSV)
          </button>
        </div>
      </div>

      <div className="relative self-start">
        <div className="inline-flex items-center rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-1 text-xs">
          {PRESETS.map((d) => {
            const ativo = periodo.tipo === 'preset' && periodo.dias === d
            return (
              <button key={d} onClick={() => { setAberto(false); onPeriodo({ tipo: 'preset', dias: d }) }}
                className={cn('px-3 py-1.5 rounded-lg font-medium transition-colors',
                  ativo ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200')}>
                {d} dias
              </button>
            )
          })}
          <button onClick={() => setAberto((v) => !v)}
            className={cn('px-3 py-1.5 rounded-lg font-medium inline-flex items-center gap-1.5 transition-colors',
              periodo.tipo === 'custom' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200')}>
            <Calendar className="h-3.5 w-3.5" />Personalizado
          </button>
        </div>
        {aberto && (
          <div className="absolute right-0 z-20 mt-2 w-72 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-lg space-y-3">
            <label className="block text-xs text-gray-500">De
              <input type="date" value={ini} onChange={(e) => setIni(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm" />
            </label>
            <label className="block text-xs text-gray-500">Até
              <input type="date" value={fim} onChange={(e) => setFim(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm" />
            </label>
            <button disabled={!ini || !fim}
              onClick={() => { onPeriodo({ tipo: 'custom', ini, fim }); setAberto(false) }}
              className="w-full rounded-lg bg-emerald-600 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-40">
              Aplicar
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Seção ─────────────────────────────────────────────────────────────
export function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-500">{titulo}</h2>
      {children}
    </section>
  )
}

export function Esqueleto({ className }: { className?: string }) {
  return <div className={cn('bg-gray-100 dark:bg-gray-700 animate-pulse rounded-xl', className)} />
}

// ── AGORA: status em tempo real ───────────────────────────────────────
export function CardAgora({ icone: Icone, titulo, valor, sub, tom = 'verde', href, carregando, destaque }: {
  icone: Icone; titulo: string; valor: string | number; sub?: string; tom?: Tom; href?: string; carregando?: boolean; destaque?: boolean
}) {
  const t = TOM[tom]
  const corpo = (
    <div className={cn('relative h-full overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-sm p-4 pl-5 transition-shadow',
      href && 'hover:shadow-md cursor-pointer', destaque && 'ring-1 ring-amber-300')}>
      <span aria-hidden className={cn('absolute inset-y-0 left-0 w-1', t.borda)} />
      <div className="flex items-center gap-2 text-xs text-gray-500">
        <span className={cn('inline-flex h-6 w-6 items-center justify-center rounded-md', t.fundo)}><Icone className={cn('h-3.5 w-3.5', t.icone)} /></span>
        <span className="font-medium truncate">{titulo}</span>
      </div>
      {carregando ? <Esqueleto className="h-8 w-24 mt-3" /> : (
        <p className="mt-2 text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100 break-words">{valor}</p>
      )}
      {sub && <p className={cn('mt-1 text-xs', destaque ? 'text-amber-600 font-medium' : 'text-gray-500')}>{sub}</p>}
    </div>
  )
  return href ? <Link href={href} className="block">{corpo}</Link> : corpo
}

// ── RESUMO DO PERÍODO: valor + variação + minigráfico ─────────────────
export function CardResumo({ icone: Icone, titulo, valor, anterior, atual, sub, serie, tom = 'verde', inverso, dica, carregando }: {
  icone: Icone
  titulo: string
  valor: string
  /** números crus para calcular a variação; sem `anterior` mostra "sem base anterior" */
  atual?: number
  anterior?: number
  sub?: string
  serie?: number[]
  tom?: Tom
  /** true quando subir é ruim (ex.: despesas) */
  inverso?: boolean
  dica?: string
  carregando?: boolean
}) {
  const t = TOM[tom]
  const pct = atual !== undefined && anterior !== undefined ? variacaoPct(atual, anterior) : null
  const semBase = pct === null
  const subiu = pct !== null && pct > 0.05
  const caiu = pct !== null && pct < -0.05
  const bom = inverso ? caiu : subiu
  const ruim = inverso ? subiu : caiu
  const dados = (serie ?? []).map((v, i) => ({ i, v }))
  const idGrad = `g-${titulo.replace(/\W/g, '')}`

  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-sm p-4 flex flex-col">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 text-xs text-gray-500">
          <span className={cn('inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md', t.fundo)}><Icone className={cn('h-3.5 w-3.5', t.icone)} /></span>
          <span className="font-medium truncate">{titulo}</span>
        </div>
        {dica && <span title={dica} className="text-gray-400"><Info className="h-3.5 w-3.5" /></span>}
      </div>
      {carregando ? <Esqueleto className="h-8 w-28 mt-3" /> : (
        <div className="mt-2 flex items-baseline gap-2 flex-wrap">
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{valor}</p>
          {semBase ? (
            <span className="inline-flex items-center gap-1 text-xs text-gray-400"><Minus className="h-3 w-3" />sem base anterior</span>
          ) : (
            <span className={cn('inline-flex items-center gap-1 text-xs font-semibold', bom ? 'text-emerald-600' : ruim ? 'text-red-500' : 'text-gray-400')}>
              {subiu ? <TrendingUp className="h-3 w-3" /> : caiu ? <TrendingDown className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
              {pct > 0 ? '+' : ''}{Math.round(pct!)}%
            </span>
          )}
        </div>
      )}
      {sub && <p className="mt-1 text-xs text-gray-500">{sub}</p>}
      <div className="mt-auto pt-2 h-10">
        {dados.length > 1 && !carregando && (
          <ResponsiveContainer width="100%" height={36}>
            <AreaChart data={dados} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={idGrad} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={t.linha} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={t.linha} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area type="monotone" dataKey="v" stroke={t.linha} strokeWidth={1.5} fill={`url(#${idGrad})`} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}

// ── ANÁLISE: movimento por dia (gráfico ⇄ tabela, CSV) ────────────────
export interface SerieMov { chave: string; nome: string; cor: string }

export function GraficoMovimento({ titulo, subtitulo, series, dados, formato, nomeCsv, carregando }: {
  titulo: string
  subtitulo?: string
  series: SerieMov[]
  /** cada linha: { data: 'YYYY-MM-DD', rotulo: '12 nov', [chave]: número } */
  dados: ({ data: string; rotulo: string } & Record<string, number | string>)[]
  formato: (v: number) => string
  nomeCsv: string
  carregando?: boolean
}) {
  const [tabela, setTabela] = useState(false)
  const totais = series.map((s) => dados.reduce((acc, d) => acc + Number(d[s.chave] ?? 0), 0))

  function csv() {
    baixarCsvTabela(nomeCsv, ['Data', ...series.map((s) => s.nome)],
      dados.map((d) => [d.data.split('-').reverse().join('/'), ...series.map((s) => Number(d[s.chave] ?? 0))]))
  }

  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-sm p-5">
      <h3 className="font-semibold text-gray-900 dark:text-gray-100">{titulo}</h3>
      {subtitulo && <p className="text-xs text-gray-500 mt-0.5">{subtitulo}</p>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {series.map((s, i) => (
            <span key={s.chave} className="inline-flex items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs">
              <span className="h-2 w-2 rounded-full" style={{ background: s.cor }} />
              <span className="text-gray-600 dark:text-gray-300">{s.nome}</span>
              <span className="font-bold text-gray-900 dark:text-gray-100">{formato(totais[i])}</span>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={() => setTabela((v) => !v)} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700">
            <Table2 className="h-3.5 w-3.5" />{tabela ? 'Ver como gráfico' : 'Ver como tabela'}
          </button>
          <button onClick={csv} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700">
            <Download className="h-3.5 w-3.5" />CSV
          </button>
        </div>
      </div>

      <div className="mt-4">
        {carregando ? <Esqueleto className="h-64" /> : tabela ? (
          <div className="max-h-72 overflow-auto rounded-lg border border-gray-100 dark:border-gray-700">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-gray-50 dark:bg-gray-800">
                <tr className="text-left text-xs text-gray-500">
                  <th className="px-3 py-2 font-medium">Data</th>
                  {series.map((s) => <th key={s.chave} className="px-3 py-2 font-medium text-right">{s.nome}</th>)}
                </tr>
              </thead>
              <tbody>
                {dados.map((d) => (
                  <tr key={d.data} className="border-t border-gray-50 dark:border-gray-700">
                    <td className="px-3 py-1.5 text-gray-600">{d.data.split('-').reverse().join('/')}</td>
                    {series.map((s) => <td key={s.chave} className="px-3 py-1.5 text-right text-gray-900 dark:text-gray-100">{formato(Number(d[s.chave] ?? 0))}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={dados} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
              <defs>
                {series.map((s) => (
                  <linearGradient key={s.chave} id={`gm-${s.chave}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={s.cor} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={s.cor} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
              <XAxis dataKey="rotulo" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={24} />
              <YAxis tick={{ fontSize: 11 }} width={56} axisLine={false} tickLine={false} tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))} />
              <Tooltip formatter={(v, n) => [formato(Number(v)), n]} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              {series.map((s) => (
                <Area key={s.chave} type="monotone" dataKey={s.chave} name={s.nome} stroke={s.cor} strokeWidth={2} fill={`url(#gm-${s.chave})`} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}

// ── ANÁLISE: rosca ────────────────────────────────────────────────────
export function Rosca({ titulo, subtitulo, itens, centroValor, centroRotulo, formato, vazio = 'Sem dados no período', carregando }: {
  titulo: string
  subtitulo?: string
  itens: { nome: string; valor: number; cor: string }[]
  centroValor?: string
  centroRotulo?: string
  formato: (v: number) => string
  vazio?: string
  carregando?: boolean
}) {
  const total = itens.reduce((s, i) => s + i.valor, 0)
  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-sm p-5">
      <h3 className="font-semibold text-gray-900 dark:text-gray-100">{titulo}</h3>
      {subtitulo && <p className="text-xs text-gray-500 mt-0.5">{subtitulo}</p>}
      {carregando ? <Esqueleto className="h-52 mt-4" /> : total <= 0 ? (
        <div className="h-52 flex items-center justify-center text-sm text-gray-400">{vazio}</div>
      ) : (
        <>
          <div className="relative mt-2 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={itens} dataKey="valor" nameKey="nome" innerRadius="72%" outerRadius="95%" paddingAngle={2} stroke="none">
                  {itens.map((i) => <Cell key={i.nome} fill={i.cor} />)}
                </Pie>
                <Tooltip formatter={(v) => formato(Number(v))} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            {centroValor && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-base font-bold text-gray-900 dark:text-gray-100">{centroValor}</span>
                {centroRotulo && <span className="text-[11px] text-gray-500">{centroRotulo}</span>}
              </div>
            )}
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            {itens.map((i) => (
              <li key={i.nome} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 min-w-0"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: i.cor }} /><span className="truncate text-gray-700 dark:text-gray-300">{i.nome}</span></span>
                <span className="shrink-0 text-gray-900 dark:text-gray-100"><b>{formato(i.valor)}</b> <span className="text-gray-400">· {Math.round((i.valor / total) * 100)}%</span></span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

