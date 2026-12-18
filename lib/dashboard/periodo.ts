// Período do Dashboard Padrão NuSystem (7/30/60/90 dias ou personalizado),
// sempre com o período anterior de mesmo tamanho para comparação.

export type PeriodoPreset = 7 | 30 | 60 | 90
export type PeriodoEscolha = { tipo: 'preset'; dias: PeriodoPreset } | { tipo: 'custom'; ini: string; fim: string }

export interface Intervalo { ini: string; fim: string }
export interface PeriodoCalculado { atual: Intervalo; anterior: Intervalo; dias: number }

const MS_DIA = 86_400_000

export function paraISO(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dia}`
}

export function deISO(s: string): Date {
  return new Date(s.slice(0, 10) + 'T12:00:00')
}

export function somarDias(iso: string, n: number): string {
  return paraISO(new Date(deISO(iso).getTime() + n * MS_DIA))
}

export function calcularPeriodo(p: PeriodoEscolha, hoje = new Date()): PeriodoCalculado {
  let ini: string
  let fim: string
  if (p.tipo === 'preset') {
    fim = paraISO(hoje)
    ini = somarDias(fim, -(p.dias - 1))
  } else {
    ini = p.ini <= p.fim ? p.ini : p.fim
    fim = p.ini <= p.fim ? p.fim : p.ini
  }
  const dias = Math.round((deISO(fim).getTime() - deISO(ini).getTime()) / MS_DIA) + 1
  return {
    atual: { ini, fim },
    anterior: { ini: somarDias(ini, -dias), fim: somarDias(ini, -1) },
    dias,
  }
}

export function diasDoIntervalo(i: Intervalo): string[] {
  const out: string[] = []
  for (let d = i.ini; d <= i.fim; d = somarDias(d, 1)) out.push(d)
  return out
}

export function dentro(data: string | null | undefined, i: Intervalo): boolean {
  if (!data) return false
  const d = data.slice(0, 10)
  return d >= i.ini && d <= i.fim
}

export function fmtDataCurta(iso: string): string {
  return deISO(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '')
}

export function fmtDataLonga(iso: string): string {
  return deISO(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/\./g, '')
}

export function rotuloIntervalo(i: Intervalo): string {
  return `${fmtDataLonga(i.ini)} – ${fmtDataLonga(i.fim)}`
}

// Variação percentual; null quando não há base anterior (evita "+∞%").
export function variacaoPct(atual: number, anterior: number): number | null {
  if (!anterior) return null
  return ((atual - anterior) / Math.abs(anterior)) * 100
}

// Soma por dia a partir de linhas { data, valor }.
export function somarPorDia(linhas: { data: string | null | undefined; valor: number }[], dias: string[]): number[] {
  const mapa = new Map<string, number>(dias.map((d) => [d, 0]))
  for (const l of linhas) {
    const d = l.data?.slice(0, 10)
    if (d && mapa.has(d)) mapa.set(d, (mapa.get(d) ?? 0) + l.valor)
  }
  return dias.map((d) => mapa.get(d) ?? 0)
}

// CSV para Excel brasileiro (";", vírgula decimal, BOM UTF-8).
export function baixarCsvTabela(nomeArquivo: string, cabecalho: string[], linhas: (string | number)[][]): void {
  const esc = (v: string | number) => {
    const s = typeof v === 'number' ? String(v).replace('.', ',') : v
    return `"${s.replace(/"/g, '""')}"`
  }
  const corpo = [cabecalho, ...linhas].map((l) => l.map(esc).join(';')).join('\r\n')
  const blob = new Blob(['﻿' + corpo], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${nomeArquivo}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

// ── Filtro de período sincronizado com a URL (?periodo=30 | ?de=AAAA-MM-DD&ate=AAAA-MM-DD) ──
const PRESETS_VALIDOS = [7, 30, 60, 90]

export function periodoDaUrl(busca: string): PeriodoEscolha | null {
  const q = new URLSearchParams(busca)
  const de = q.get('de')
  const ate = q.get('ate')
  const rx = /^\d{4}-\d{2}-\d{2}$/
  if (de && ate && rx.test(de) && rx.test(ate)) return { tipo: 'custom', ini: de, fim: ate }
  const d = Number(q.get('periodo'))
  if (PRESETS_VALIDOS.includes(d)) return { tipo: 'preset', dias: d as PeriodoPreset }
  return null
}

export function periodoParaUrl(p: PeriodoEscolha): string {
  return p.tipo === 'preset' ? `?periodo=${p.dias}` : `?de=${p.ini}&ate=${p.fim}`
}
