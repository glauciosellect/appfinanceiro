// Leitura de projeto em PDF por IA. Fica DESLIGADA até existir ANTHROPIC_API_KEY no ambiente.
// Nunca guardar a chave no código. Gasto é limitado por franquia mensal e por um teto global.

import { FRANQUIA_MENSAL, TAMANHO_MAX_PDF } from './constantes'
export { FRANQUIA_MENSAL, TAMANHO_MAX_PDF }

export interface ItemLido { descricao: string; quantidade: number; unidade: string; ambiente?: string }

export const PROMPT_LEITURA = `Você lê projetos elétricos e de CFTV/alarme em PDF. Liste os itens que dá para CONTAR no projeto
(pontos de luz, tomadas, interruptores, quadros, câmeras, sensores, metros de eletroduto/cabo quando estiverem indicados).
Responda SOMENTE com JSON válido neste formato, sem texto fora dele:
{"itens":[{"descricao":"...","quantidade":0,"unidade":"un|m","ambiente":"..."}],"observacoes":"o que ficou incerto ou ilegível"}
Não invente quantidades que não estão no projeto; se não tiver certeza, diga em observacoes.`

export function iaConfigurada(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY)
}

/** Custo estimado em US$ com preços por milhão de tokens vindos do ambiente (padrão conservador). */
export function custoUsd(tokensEntrada: number, tokensSaida: number): number {
  const pIn = Number(process.env.IA_PRECO_ENTRADA_USD_MTOK ?? 3)
  const pOut = Number(process.env.IA_PRECO_SAIDA_USD_MTOK ?? 15)
  return (tokensEntrada * pIn + tokensSaida * pOut) / 1_000_000
}

export function extrairItens(texto: string): { itens: ItemLido[]; observacoes: string } | null {
  const ini = texto.indexOf('{')
  const fim = texto.lastIndexOf('}')
  if (ini < 0 || fim <= ini) return null
  try {
    const j = JSON.parse(texto.slice(ini, fim + 1)) as { itens?: unknown; observacoes?: unknown }
    if (!Array.isArray(j.itens)) return null
    const itens: ItemLido[] = j.itens
      .map((i) => i as Partial<ItemLido>)
      .filter((i) => typeof i.descricao === 'string' && Number(i.quantidade) > 0)
      .map((i) => ({
        descricao: String(i.descricao).slice(0, 120), quantidade: Number(i.quantidade),
        unidade: i.unidade === 'm' ? 'm' : 'un', ambiente: typeof i.ambiente === 'string' ? i.ambiente.slice(0, 60) : undefined,
      }))
    return { itens, observacoes: typeof j.observacoes === 'string' ? j.observacoes : '' }
  } catch {
    return null
  }
}
