// CSV para o contador abrir no Excel: separador ponto e vírgula, BOM UTF-8, valores com vírgula decimal.

export function intervaloDoMes(mes: string): { inicio: string; fim: string; proximo: string } | null {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(mes)
  if (!m) return null
  const ano = Number(m[1])
  const mm = Number(m[2])
  const prox = mm === 12 ? `${ano + 1}-01-01` : `${ano}-${String(mm + 1).padStart(2, '0')}-01`
  return { inicio: `${m[1]}-${m[2]}-01`, fim: prox, proximo: prox }
}

export function celula(v: unknown): string {
  if (v === null || v === undefined) return ''
  let s = typeof v === 'number' ? v.toFixed(2).replace('.', ',') : String(v)
  // evita que o Excel execute fórmulas vindas de texto digitado por clientes
  if (/^[=+\-@\t\r]/.test(s) && typeof v !== 'number') s = "'" + s
  if (/[;"\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"'
  return s
}

export function paraCsv(cabecalho: string[], linhas: unknown[][]): string {
  const todas = [cabecalho, ...linhas].map((l) => l.map(celula).join(';'))
  return '﻿' + todas.join('\r\n') + '\r\n'
}

export function dataBr(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = iso.slice(0, 10).split('-')
  return d.length === 3 ? `${d[2]}/${d[1]}/${d[0]}` : iso
}
