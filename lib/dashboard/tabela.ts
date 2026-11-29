// Lógica pura da tabela de detalhamento do dashboard (busca, ordenação, paginação).
// Fica separada do componente para ser testada sem navegador.

export type Linha = Record<string, string | number | null | undefined>
export type Direcao = 'asc' | 'desc'

function normalizar(v: unknown): string {
  return String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/** Busca sem acento e sem diferenciar maiúsculas, em todas as chaves informadas. */
export function filtrarLinhas<T extends Linha>(linhas: T[], busca: string, chaves: string[]): T[] {
  const termos = normalizar(busca).split(/\s+/).filter(Boolean)
  if (!termos.length) return linhas
  return linhas.filter((l) => {
    const texto = chaves.map((c) => normalizar(l[c])).join(' ')
    return termos.every((t) => texto.includes(t))
  })
}

/** Ordena sem alterar a lista original. Números como número, o resto como texto (pt-BR). Vazios vão sempre ao fim. */
export function ordenarLinhas<T extends Linha>(linhas: T[], chave: string, dir: Direcao): T[] {
  const sinal = dir === 'asc' ? 1 : -1
  return [...linhas].sort((a, b) => {
    const va = a[chave], vb = b[chave]
    const aVazio = va === null || va === undefined || va === ''
    const bVazio = vb === null || vb === undefined || vb === ''
    if (aVazio || bVazio) return aVazio === bVazio ? 0 : aVazio ? 1 : -1
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * sinal
    return String(va).localeCompare(String(vb), 'pt-BR', { numeric: true, sensitivity: 'base' }) * sinal
  })
}

export function totalPaginas(total: number, tamanho: number): number {
  return Math.max(1, Math.ceil(total / tamanho))
}

/** Página 1-based; página fora do intervalo é corrigida para a mais próxima. */
export function paginar<T>(linhas: T[], pagina: number, tamanho: number): { itens: T[]; pagina: number; paginas: number; de: number; ate: number } {
  const paginas = totalPaginas(linhas.length, tamanho)
  const p = Math.min(Math.max(1, pagina), paginas)
  const ini = (p - 1) * tamanho
  const itens = linhas.slice(ini, ini + tamanho)
  return { itens, pagina: p, paginas, de: linhas.length ? ini + 1 : 0, ate: ini + itens.length }
}
