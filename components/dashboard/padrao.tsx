'use client'

// Dashboard Padrão NuClick — componentes compartilhados entre os produtos.
// Segue docs/NUCLICK_DASHBOARD_MASTER.md. Cores vêm de tokens semânticos
// (--nc-*, em app/globals.css); no SyncroMoney --nc-primary/--nc-secondary são verdes.
// Estrutura: título + período · AGORA · RESUMO DO PERÍODO · ANÁLISE.

import { useId, useState, useSyncExternalStore, type ComponentType, type ReactNode } from 'react'
import Link from 'next/link'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { Calendar, Download, RefreshCw, Table2, BarChart3, TrendingUp, TrendingDown, Minus, Info, AlertCircle, ShieldAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import { baixarCsvTabela, variacaoPct, type PeriodoEscolha, type PeriodoPreset } from '@/lib/dashboard/periodo'

type Icone = ComponentType<{ className?: string; style?: React.CSSProperties }>
export type Tom = 'verde' | 'ambar' | 'vermelho' | 'azul' | 'roxo'

// Tom do card → token semântico do MASTER
export const COR_TOM: Record<Tom, string> = {
  verde: 'var(--nc-primary)',
  ambar: 'var(--nc-warning)',
  vermelho: 'var(--nc-danger)',
  azul: 'var(--nc-info)',
  roxo: 'var(--nc-accent)',
}
// Série de cores para categorias (consistentes entre gráficos relacionados)
export const CORES_CATEGORIA = ['var(--nc-primary)', 'var(--nc-info)', 'var(--nc-warning)', 'var(--nc-accent)', 'var(--nc-secondary)', 'var(--nc-danger)', 'var(--nc-success)', 'var(--nc-text-secondary)']

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nc-primary)]'
const CARTAO = 'rounded-2xl border border-[var(--nc-border)] bg-[var(--nc-surface)] shadow-sm'

function chip(cor: string): React.CSSProperties {
  return { background: `color-mix(in srgb, ${cor} 14%, transparent)`, color: cor }
}

// Respeita prefers-reduced-motion nas animações dos gráficos
function useSemAnimacao(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia('(prefers-reduced-motion: reduce)')
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false,
  )
}

// ── Título, período e ações ───────────────────────────────────────────
const PRESETS: PeriodoPreset[] = [7, 30, 60, 90]

export function DashTitulo({
  titulo = 'Dashboard', subtitulo, periodo, onPeriodo, atualizadoEm, onAtualizar, atualizando, onExportar, exportarDesabilitado,
}: {
  titulo?: string
  subtitulo: string
  periodo: PeriodoEscolha
  onPeriodo: (p: PeriodoEscolha) => void
  atualizadoEm: Date | null
  onAtualizar: () => void
  atualizando?: boolean
  onExportar: () => void
  exportarDesabilitado?: boolean
}) {
  const [aberto, setAberto] = useState(false)
  const [ini, setIni] = useState(periodo.tipo === 'custom' ? periodo.ini : '')
  const [fim, setFim] = useState(periodo.tipo === 'custom' ? periodo.fim : '')
  const hora = atualizadoEm?.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  const invalido = !ini || !fim || ini > fim
  const idPop = useId()

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-[var(--nc-text-primary)]">{titulo}</h1>
        <p className="text-sm text-[var(--nc-text-secondary)] mt-0.5">{subtitulo}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs" aria-live="polite">
          <span className="text-[var(--nc-text-secondary)]">{atualizando ? 'Atualizando…' : hora ? `Atualizado às ${hora}` : 'Carregando…'}</span>
          <button onClick={onAtualizar} disabled={atualizando} className={cn('inline-flex min-h-8 items-center gap-1 rounded font-medium text-[var(--nc-primary)] hover:underline disabled:opacity-50', FOCO)}>
            <RefreshCw className={cn('h-3 w-3', atualizando && 'animate-spin')} />Atualizar
          </button>
          <button onClick={onExportar} disabled={exportarDesabilitado} className={cn('inline-flex min-h-8 items-center gap-1 rounded font-medium text-[var(--nc-primary)] hover:underline disabled:opacity-50', FOCO)}>
            <Download className="h-3 w-3" />Exportar resumo (CSV)
          </button>
        </div>
      </div>

      <div className="relative self-start">
        <div role="group" aria-label="Período" className={cn('inline-flex flex-wrap items-center rounded-xl p-1 text-xs', CARTAO)}>
          {PRESETS.map((d) => {
            const ativo = periodo.tipo === 'preset' && periodo.dias === d
            return (
              <button key={d} aria-pressed={ativo} onClick={() => { setAberto(false); onPeriodo({ tipo: 'preset', dias: d }) }}
                className={cn('min-h-11 sm:min-h-9 px-3 rounded-lg font-medium transition-colors', FOCO,
                  ativo ? 'text-[var(--nc-primary)]' : 'text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)]')}
                style={ativo ? chip('var(--nc-primary)') : undefined}>
                {d} dias
              </button>
            )
          })}
          <button aria-pressed={periodo.tipo === 'custom'} aria-expanded={aberto} aria-controls={idPop} onClick={() => setAberto((v) => !v)}
            className={cn('min-h-11 sm:min-h-9 px-3 rounded-lg font-medium inline-flex items-center gap-1.5 transition-colors', FOCO,
              periodo.tipo === 'custom' ? 'text-[var(--nc-primary)]' : 'text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)]')}
            style={periodo.tipo === 'custom' ? chip('var(--nc-primary)') : undefined}>
            <Calendar className="h-3.5 w-3.5" />Personalizado
          </button>
        </div>
        {aberto && (
          <div id={idPop} role="dialog" aria-label="Período personalizado" onKeyDown={(e) => e.key === 'Escape' && setAberto(false)}
            className="absolute right-0 z-20 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--nc-border)] bg-[var(--nc-surface-elevated)] p-4 shadow-lg space-y-3">
            <label className="block text-xs text-[var(--nc-text-secondary)]">De
              <input type="date" value={ini} max={fim || undefined} onChange={(e) => setIni(e.target.value)} className="mt-1 w-full min-h-10 rounded-lg border border-[var(--nc-border)] px-2 text-sm" />
            </label>
            <label className="block text-xs text-[var(--nc-text-secondary)]">Até
              <input type="date" value={fim} min={ini || undefined} onChange={(e) => setFim(e.target.value)} className="mt-1 w-full min-h-10 rounded-lg border border-[var(--nc-border)] px-2 text-sm" />
            </label>
            {ini && fim && ini > fim && <p role="alert" className="text-xs text-[var(--nc-danger)]">A data inicial deve ser anterior à final.</p>}
            <button disabled={invalido}
              onClick={() => { onPeriodo({ tipo: 'custom', ini, fim }); setAberto(false) }}
              className={cn('w-full min-h-11 rounded-lg text-sm font-semibold text-white disabled:opacity-40', FOCO)} style={{ background: 'var(--nc-primary)' }}>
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
  const id = useId()
  return (
    <section className="space-y-3" aria-labelledby={id}>
      <h2 id={id} className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--nc-text-secondary)]">{titulo}</h2>
      {children}
    </section>
  )
}

export function Esqueleto({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-xl bg-[var(--nc-surface-muted)]', className)} />
}

// ── Estados: erro / acesso negado ─────────────────────────────────────
export function EstadoPainel({ tipo, mensagem, onTentar }: { tipo: 'erro' | 'negado'; mensagem?: string; onTentar?: () => void }) {
  const negado = tipo === 'negado'
  const Icone = negado ? ShieldAlert : AlertCircle
  return (
    <div role="alert" className={cn('flex flex-col items-center gap-2 px-6 py-10 text-center', CARTAO)}>
      <Icone className="h-8 w-8" style={{ color: 'var(--nc-danger)' }} />
      <p className="font-semibold text-[var(--nc-text-primary)]">{negado ? 'Acesso não autorizado' : 'Não foi possível carregar os dados'}</p>
      <p className="max-w-md text-sm text-[var(--nc-text-secondary)]">
        {negado ? 'Sua sessão expirou ou você não tem permissão para ver estes dados. Entre novamente para continuar.' : (mensagem || 'Verifique sua conexão e tente novamente.')}
      </p>
      {negado ? (
        <Link href="/login" className={cn('mt-2 inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-semibold text-white', FOCO)} style={{ background: 'var(--nc-primary)' }}>Entrar novamente</Link>
      ) : onTentar && (
        <button onClick={onTentar} className={cn('mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white', FOCO)} style={{ background: 'var(--nc-primary)' }}>
          <RefreshCw className="h-4 w-4" />Tentar novamente
        </button>
      )}
    </div>
  )
}

// ── AGORA: status em tempo real ───────────────────────────────────────
export function CardAgora({ icone: Icone, titulo, valor, sub, tom = 'verde', href, carregando, destaque, dica }: {
  icone: Icone; titulo: string; valor: string | number; sub?: string; tom?: Tom; href?: string; carregando?: boolean; destaque?: boolean; dica?: string
}) {
  const cor = COR_TOM[tom]
  const corpo = (
    <div title={dica} className={cn('relative h-full overflow-hidden p-4 pl-5 transition-shadow', CARTAO, href && 'hover:shadow-md cursor-pointer')}
      style={destaque ? { boxShadow: `0 0 0 1px ${cor}` } : undefined}>
      <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: cor }} />
      <div className="flex items-center gap-2 text-xs text-[var(--nc-text-secondary)]">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md" style={chip(cor)}><Icone className="h-3.5 w-3.5" /></span>
        <span className="font-medium truncate">{titulo}</span>
      </div>
      {carregando ? <Esqueleto className="h-8 w-24 mt-3" /> : (
        <p className="mt-2 text-xl sm:text-2xl font-bold tabular-nums text-[var(--nc-text-primary)] break-words">{valor}</p>
      )}
      {sub && <p className="mt-1 text-xs" style={{ color: destaque ? cor : 'var(--nc-text-secondary)', fontWeight: destaque ? 600 : 400 }}>{destaque && 'Requer atenção — '}{sub}</p>}
    </div>
  )
  return href ? <Link href={href} className={cn('block rounded-2xl', FOCO)}>{corpo}</Link> : corpo
}

// ── RESUMO DO PERÍODO: valor + variação + minigráfico ─────────────────
export function CardResumo({ icone: Icone, titulo, valor, anterior, atual, anteriorTxt, sub, serie, tom = 'verde', inverso, dica, carregando }: {
  icone: Icone
  titulo: string
  valor: string
  /** números crus para calcular a variação; sem `anterior` mostra "sem base anterior" */
  atual?: number
  anterior?: number
  /** valor do período anterior já formatado, para exibir a comparação em texto */
  anteriorTxt?: string
  sub?: string
  serie?: number[]
  tom?: Tom
  /** true quando subir é ruim (ex.: despesas, vencidos) — a cor da variação inverte */
  inverso?: boolean
  /** fórmula/definição do indicador */
  dica?: string
  carregando?: boolean
}) {
  const semAnim = useSemAnimacao()
  const cor = COR_TOM[tom]
  const pct = atual !== undefined && anterior !== undefined ? variacaoPct(atual, anterior) : null
  const semBase = pct === null
  const subiu = pct !== null && pct > 0.05
  const caiu = pct !== null && pct < -0.05
  const bom = inverso ? caiu : subiu
  const ruim = inverso ? subiu : caiu
  const corVar = bom ? 'var(--nc-success)' : ruim ? 'var(--nc-danger)' : 'var(--nc-text-secondary)'
  const dados = (serie ?? []).map((v, i) => ({ i, v }))
  const idGrad = `g-${useId().replace(/:/g, '')}`
  const textoVar = semBase ? 'sem base de comparação' : `${subiu ? 'aumento' : caiu ? 'queda' : 'estável'} de ${Math.abs(Math.round(pct!))}% ${bom ? '(favorável)' : ruim ? '(desfavorável)' : ''}`

  return (
    <div className={cn('p-4 flex flex-col', CARTAO)}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 text-xs text-[var(--nc-text-secondary)]">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md" style={chip(cor)}><Icone className="h-3.5 w-3.5" /></span>
          <span className="font-medium truncate">{titulo}</span>
        </div>
        {dica && <span role="img" aria-label={`Definição: ${dica}`} title={dica} tabIndex={0} className={cn('rounded text-[var(--nc-text-secondary)]', FOCO)}><Info className="h-3.5 w-3.5" /></span>}
      </div>
      {carregando ? <Esqueleto className="h-8 w-28 mt-3" /> : (
        <div className="mt-2 flex items-baseline gap-2 flex-wrap">
          <p className="text-2xl font-bold tabular-nums text-[var(--nc-text-primary)]">{valor}</p>
          {semBase ? (
            <span className="inline-flex items-center gap-1 text-xs text-[var(--nc-text-secondary)]"><Minus className="h-3 w-3" />sem base anterior</span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums" style={{ color: corVar }} title={textoVar}>
              {subiu ? <TrendingUp className="h-3 w-3" /> : caiu ? <TrendingDown className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
              {pct > 0 ? '+' : ''}{Math.round(pct!)}%
              <span className="sr-only">{textoVar}</span>
            </span>
          )}
        </div>
      )}
      {(sub || anteriorTxt) && (
        <p className="mt-1 text-xs text-[var(--nc-text-secondary)]">{sub}{sub && anteriorTxt ? ' · ' : ''}{anteriorTxt && `antes: ${anteriorTxt}`}</p>
      )}
      <div className="mt-auto pt-2 h-10" aria-hidden>
        {dados.length > 1 && !carregando && (
          <ResponsiveContainer width="100%" height={36}>
            <AreaChart data={dados} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={idGrad} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={cor} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={cor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area type="monotone" dataKey="v" stroke={cor} strokeWidth={1.5} fill={`url(#${idGrad})`} isAnimationActive={!semAnim} animationDuration={400} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}

// ── ANÁLISE: movimento por dia (gráfico ⇄ tabela, legenda clicável, CSV) ──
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
  const semAnim = useSemAnimacao()
  const [tabela, setTabela] = useState(false)
  const [ocultas, setOcultas] = useState<string[]>([])
  const totais = series.map((s) => dados.reduce((acc, d) => acc + Number(d[s.chave] ?? 0), 0))
  const vazio = !carregando && totais.every((t) => t === 0)
  const visiveis = series.filter((s) => !ocultas.includes(s.chave))
  const resumoTxt = `${titulo}: ` + series.map((s, i) => `${s.nome} ${formato(totais[i])}`).join('; ') + (dados.length ? `, de ${dados[0].rotulo} a ${dados[dados.length - 1].rotulo}.` : '.')

  function alternar(chave: string) {
    setOcultas((o) => (o.includes(chave) ? o.filter((c) => c !== chave) : [...o, chave]))
  }
  function csv() {
    baixarCsvTabela(nomeCsv, ['Data', ...series.map((s) => s.nome)],
      dados.map((d) => [d.data.split('-').reverse().join('/'), ...series.map((s) => Number(d[s.chave] ?? 0))]))
  }
  const btn = cn('inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-lg border border-[var(--nc-border)] px-3 text-xs font-medium text-[var(--nc-text-secondary)] hover:bg-[var(--nc-surface-muted)]', FOCO)

  return (
    <div className={cn('p-5', CARTAO)}>
      <h3 className="font-semibold text-[var(--nc-text-primary)]">{titulo}</h3>
      {subtitulo && <p className="text-xs text-[var(--nc-text-secondary)] mt-0.5">{subtitulo}</p>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Séries do gráfico (clique para mostrar ou ocultar)">
          {series.map((s, i) => {
            const off = ocultas.includes(s.chave)
            return (
              <button key={s.chave} aria-pressed={!off} onClick={() => alternar(s.chave)}
                className={cn('inline-flex min-h-11 sm:min-h-9 items-center gap-2 rounded-lg border border-[var(--nc-border)] px-3 text-xs', FOCO, off && 'opacity-50')}>
                <span className="h-2 w-2 rounded-full" style={{ background: s.cor }} />
                <span className={cn('text-[var(--nc-text-secondary)]', off && 'line-through')}>{s.nome}</span>
                <span className="font-bold tabular-nums text-[var(--nc-text-primary)]">{formato(totais[i])}</span>
              </button>
            )
          })}
        </div>
        <div className="flex gap-2">
          <button onClick={() => setTabela((v) => !v)} className={btn} aria-pressed={tabela}>
            {tabela ? <BarChart3 className="h-3.5 w-3.5" /> : <Table2 className="h-3.5 w-3.5" />}{tabela ? 'Ver como gráfico' : 'Ver como tabela'}
          </button>
          <button onClick={csv} disabled={vazio || carregando} className={cn(btn, 'disabled:opacity-40')}>
            <Download className="h-3.5 w-3.5" />CSV
          </button>
        </div>
      </div>

      <div className="mt-4">
        {carregando ? <Esqueleto className="h-64" /> : vazio ? (
          <div className="flex h-64 flex-col items-center justify-center gap-1 rounded-xl bg-[var(--nc-surface-muted)] text-center">
            <BarChart3 className="h-8 w-8 text-[var(--nc-text-secondary)] opacity-50" />
            <p className="text-sm font-medium text-[var(--nc-text-primary)]">Sem movimentação no período</p>
            <p className="text-xs text-[var(--nc-text-secondary)]">Tente outro período ou registre lançamentos.</p>
          </div>
        ) : tabela ? (
          <div className="max-h-72 overflow-auto rounded-xl border border-[var(--nc-border)]">
            <table className="w-full text-sm">
              <caption className="sr-only">{resumoTxt}</caption>
              <thead className="sticky top-0 bg-[var(--nc-surface-muted)]">
                <tr className="text-left text-xs text-[var(--nc-text-secondary)]">
                  <th scope="col" className="px-3 py-2 font-medium">Data</th>
                  {series.map((s) => <th key={s.chave} scope="col" className="px-3 py-2 font-medium text-right">{s.nome}</th>)}
                </tr>
              </thead>
              <tbody>
                {dados.map((d) => (
                  <tr key={d.data} className="border-t border-[var(--nc-border)]">
                    <td className="px-3 py-1.5 text-[var(--nc-text-secondary)]">{d.data.split('-').reverse().join('/')}</td>
                    {series.map((s) => <td key={s.chave} className="px-3 py-1.5 text-right tabular-nums text-[var(--nc-text-primary)]">{formato(Number(d[s.chave] ?? 0))}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div role="img" aria-label={resumoTxt}>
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
                <CartesianGrid strokeDasharray="3 3" stroke="var(--nc-border)" vertical={false} />
                <XAxis dataKey="rotulo" tick={{ fontSize: 11, fill: 'var(--nc-text-secondary)' }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={24} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--nc-text-secondary)' }} width={56} axisLine={false} tickLine={false} tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))} />
                <Tooltip formatter={(v, n) => [formato(Number(v)), n]} labelFormatter={(l) => String(l)}
                  contentStyle={{ borderRadius: 12, fontSize: 12, background: 'var(--nc-surface-elevated)', border: '1px solid var(--nc-border)', color: 'var(--nc-text-primary)' }} />
                {visiveis.map((s) => (
                  <Area key={s.chave} type="monotone" dataKey={s.chave} name={s.nome} stroke={s.cor} strokeWidth={2} fill={`url(#gm-${s.chave})`} isAnimationActive={!semAnim} animationDuration={500} />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  )
}

// ── ANÁLISE: rosca com legenda clicável ───────────────────────────────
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
  const semAnim = useSemAnimacao()
  const [ocultos, setOcultos] = useState<string[]>([])
  const visiveis = itens.filter((i) => !ocultos.includes(i.nome))
  const totalTodos = itens.reduce((s, i) => s + i.valor, 0)
  const total = visiveis.reduce((s, i) => s + i.valor, 0)
  const resumoTxt = `${titulo}: ` + itens.map((i) => `${i.nome} ${formato(i.valor)}`).join('; ') + '.'

  return (
    <div className={cn('p-5', CARTAO)}>
      <h3 className="font-semibold text-[var(--nc-text-primary)]">{titulo}</h3>
      {subtitulo && <p className="text-xs text-[var(--nc-text-secondary)] mt-0.5">{subtitulo}</p>}
      {carregando ? <Esqueleto className="h-52 mt-4" /> : totalTodos <= 0 ? (
        <div className="mt-4 flex h-52 items-center justify-center rounded-xl bg-[var(--nc-surface-muted)] text-sm text-[var(--nc-text-secondary)]">{vazio}</div>
      ) : (
        <>
          <div className="relative mt-2 h-48" role="img" aria-label={resumoTxt}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={visiveis} dataKey="valor" nameKey="nome" innerRadius="72%" outerRadius="95%" paddingAngle={2} stroke="none" isAnimationActive={!semAnim} animationDuration={500}>
                  {visiveis.map((i) => <Cell key={i.nome} fill={i.cor} />)}
                </Pie>
                <Tooltip formatter={(v, n) => [formato(Number(v)), n]}
                  contentStyle={{ borderRadius: 12, fontSize: 12, background: 'var(--nc-surface-elevated)', border: '1px solid var(--nc-border)', color: 'var(--nc-text-primary)' }} />
              </PieChart>
            </ResponsiveContainer>
            {centroValor && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-base font-bold tabular-nums text-[var(--nc-text-primary)]">{centroValor}</span>
                {centroRotulo && <span className="text-[11px] text-[var(--nc-text-secondary)]">{centroRotulo}</span>}
              </div>
            )}
          </div>
          <ul className="mt-3 space-y-1 text-sm">
            {itens.map((i) => {
              const off = ocultos.includes(i.nome)
              return (
                <li key={i.nome}>
                  <button aria-pressed={!off} onClick={() => setOcultos((o) => (off ? o.filter((n) => n !== i.nome) : [...o, i.nome]))}
                    className={cn('flex min-h-11 sm:min-h-8 w-full items-center justify-between gap-3 rounded-lg px-1', FOCO, off && 'opacity-50')}>
                    <span className="flex items-center gap-2 min-w-0"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: i.cor }} /><span className={cn('truncate text-[var(--nc-text-primary)]', off && 'line-through')}>{i.nome}</span></span>
                    <span className="shrink-0 tabular-nums text-[var(--nc-text-primary)]"><b>{formato(i.valor)}</b> <span className="text-[var(--nc-text-secondary)]">· {off || total <= 0 ? '—' : `${Math.round((i.valor / total) * 100)}%`}</span></span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}
