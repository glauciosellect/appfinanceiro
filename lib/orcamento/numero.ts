// Números digitados no celular: aceita vírgula ("12,50"), ponto e milhar ("1.250,00").
export function lerNumero(texto: string): number {
  const limpo = texto.trim().replace(/[^\d.,-]/g, '')
  if (!limpo) return 0
  const temVirgula = limpo.includes(',')
  const normal = temVirgula ? limpo.replace(/\./g, '').replace(',', '.') : limpo
  const n = Number(normal)
  return Number.isFinite(n) ? n : 0
}

export function textoNumero(n: number): string {
  if (!Number.isFinite(n)) return ''
  return String(Math.round(n * 100) / 100).replace('.', ',')
}
