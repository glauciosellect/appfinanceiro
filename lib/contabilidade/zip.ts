import { zipSync, strToU8 } from 'fflate'

export interface ArquivoZip { caminho: string; conteudo: Uint8Array | string }

/** Monta o ZIP em memória. Caminhos com / viram pastas. */
export function montarZip(arquivos: ArquivoZip[]): Uint8Array {
  const entradas: Record<string, Uint8Array> = {}
  for (const a of arquivos) {
    entradas[a.caminho] = typeof a.conteudo === 'string' ? strToU8(a.conteudo) : a.conteudo
  }
  return zipSync(entradas)
}

export function nomeSeguro(s: string): string {
  return s.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^\.+/, '').slice(0, 80) || 'sem-nome'
}
