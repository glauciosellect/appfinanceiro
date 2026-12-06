// CNAEs da empresa (principal e secundários), guardados em fiscal_config.cnaes.

export interface CnaeEmpresa {
  codigo: string // 7 dígitos
  descricao: string
  principal: boolean
}

export function limparCnae(v: unknown): string {
  return String(v ?? '').replace(/\D/g, '')
}

/** Aceita o que veio do banco/API e devolve só CNAEs de 7 dígitos, sem repetir, com no máximo um principal. */
export function normalizarCnaes(raw: unknown): CnaeEmpresa[] {
  if (!Array.isArray(raw)) return []
  const vistos = new Set<string>()
  const lista: CnaeEmpresa[] = []
  for (const x of raw) {
    const o = (x ?? {}) as Record<string, unknown>
    const codigo = limparCnae(o.codigo)
    if (codigo.length !== 7 || vistos.has(codigo)) continue
    vistos.add(codigo)
    lista.push({ codigo, descricao: String(o.descricao ?? '').trim(), principal: o.principal === true })
  }
  const idxPrincipal = lista.findIndex((c) => c.principal)
  return lista.map((c, i) => ({ ...c, principal: idxPrincipal === -1 ? i === 0 : i === idxPrincipal }))
}

/** CNAE que vai na nota: o escolhido (se for da empresa), senão o principal, senão o único. '' se a empresa não tem. */
export function cnaeParaEmissao(cnaes: CnaeEmpresa[], escolhido?: string): string {
  if (escolhido && cnaes.some((c) => c.codigo === escolhido)) return escolhido
  return (cnaes.find((c) => c.principal) ?? cnaes[0])?.codigo ?? ''
}
