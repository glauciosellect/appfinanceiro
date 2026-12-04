// Motor de cálculo de instalação de ar-condicionado split. Funções puras, sem banco e sem IA.
// ATENÇÃO: faixas de BTU, bitolas de tubo e disjuntor abaixo são EXEMPLOS NÃO VALIDADOS
// (valores comuns de mercado como ponto de partida). O Chefe (profissional da área) deve revisar.
// Não há preço de exemplo: o usuário informa o custo de cada item; sem custo, a linha sai "informe o valor".

export interface FaixaBtu {
  ate: number          // BTU máximo da faixa
  liquidoPol: string   // linha de líquido (tubo fino)
  succaoPol: string    // linha de sucção (tubo grosso)
  disjuntorA: number
  cabo_mm2: number
}

/** Exemplo (a validar). Ordem crescente por `ate`. */
export const FAIXAS_BTU: FaixaBtu[] = [
  { ate: 12000, liquidoPol: '1/4', succaoPol: '3/8', disjuntorA: 10, cabo_mm2: 1.5 },
  { ate: 18000, liquidoPol: '1/4', succaoPol: '1/2', disjuntorA: 16, cabo_mm2: 2.5 },
  { ate: 24000, liquidoPol: '3/8', succaoPol: '5/8', disjuntorA: 20, cabo_mm2: 2.5 },
  { ate: 36000, liquidoPol: '3/8', succaoPol: '5/8', disjuntorA: 25, cabo_mm2: 4 },
  { ate: 60000, liquidoPol: '3/8', succaoPol: '3/4', disjuntorA: 32, cabo_mm2: 6 },
]

export interface Equipamento { btu: number; distanciaM: number } // distância entre evaporadora e condensadora

export interface EntradaAr {
  equipamentos: Equipamento[]
  sobraM: number              // sobra de tubulação por equipamento
  perdaPct: number
  incluirDisjuntor: boolean
  incluirSuporte: boolean
  custos: Partial<Record<ChaveAr, number>>
  margemPct: number
  maoDeObra: { porEquipamento: number; deslocamento: number }
}

export type ChaveAr = 'tubo_liquido' | 'tubo_succao' | 'cabo' | 'dreno' | 'isolamento' | 'suporte' | 'disjuntor'

export const ROTULO_AR: Record<ChaveAr, { nome: string; unidade: string }> = {
  tubo_liquido: { nome: 'Tubo de cobre (líquido)', unidade: 'm' },
  tubo_succao: { nome: 'Tubo de cobre (sucção)', unidade: 'm' },
  cabo: { nome: 'Cabo de alimentação/comando', unidade: 'm' },
  dreno: { nome: 'Mangueira de dreno', unidade: 'm' },
  isolamento: { nome: 'Isolamento térmico da tubulação', unidade: 'm' },
  suporte: { nome: 'Suporte da condensadora', unidade: 'un' },
  disjuntor: { nome: 'Disjuntor dedicado', unidade: 'un' },
}

export const AVISO_AR = 'Faixas de BTU, bitola de tubo e disjuntor são exemplos não validados: confira antes de usar. Estimativa; não substitui projeto técnico.'

export interface LinhaAr {
  chave: ChaveAr | 'mao_obra'
  descricao: string
  unidade: string
  quantidade: number
  precoUnit: number | null
  tipo: 'produto' | 'servico'
}

const arred2 = (n: number) => Math.round(n * 100) / 100

export function faixaDoBtu(btu: number): FaixaBtu | null {
  return FAIXAS_BTU.find((f) => btu <= f.ate) ?? null
}

export function calcularArCondicionado(e: EntradaAr) {
  const margem = 1 + e.margemPct / 100
  const linhas: LinhaAr[] = []
  const avisos: string[] = []

  // soma por descrição: equipamentos de mesma faixa compartilham a mesma linha
  const acum = new Map<string, LinhaAr>()
  function somar(chave: ChaveAr, quantidade: number, descricao: string) {
    if (quantidade <= 0) return
    const k = `${chave}|${descricao}`
    const atual = acum.get(k)
    if (atual) { atual.quantidade += quantidade; return }
    const custo = e.custos[chave]
    const tem = typeof custo === 'number' && custo > 0
    acum.set(k, { chave, descricao, unidade: ROTULO_AR[chave].unidade, quantidade, precoUnit: tem ? arred2(custo * margem) : null, tipo: 'produto' })
  }

  e.equipamentos.forEach((eq, idx) => {
    if (eq.btu <= 0 || eq.distanciaM <= 0) return
    const faixa = faixaDoBtu(eq.btu)
    if (!faixa) { avisos.push(`Equipamento ${idx + 1}: ${eq.btu} BTU fora das faixas de exemplo; dimensione à mão.`); return }
    const metros = Math.ceil(eq.distanciaM * (1 + e.perdaPct / 100) + e.sobraM)
    somar('tubo_liquido', metros, `Tubo de cobre ${faixa.liquidoPol}" (líquido)`)
    somar('tubo_succao', metros, `Tubo de cobre ${faixa.succaoPol}" (sucção)`)
    somar('cabo', metros, `Cabo ${faixa.cabo_mm2} mm²`)
    somar('dreno', metros, ROTULO_AR.dreno.nome)
    somar('isolamento', metros * 2, ROTULO_AR.isolamento.nome)
    if (e.incluirSuporte) somar('suporte', 1, ROTULO_AR.suporte.nome)
    if (e.incluirDisjuntor) somar('disjuntor', 1, `Disjuntor dedicado ${faixa.disjuntorA} A`)
    if (eq.distanciaM > 15) avisos.push(`Equipamento ${idx + 1}: distância acima de 15 m; confira o limite do fabricante e a carga extra de gás.`)
  })
  linhas.push(...acum.values())

  const equipamentosValidos = e.equipamentos.filter((q) => q.btu > 0 && q.distanciaM > 0).length
  const mo = e.maoDeObra.porEquipamento * equipamentosValidos
  if (equipamentosValidos > 0) {
    linhas.push({ chave: 'mao_obra', descricao: 'Mão de obra de instalação', unidade: 'un', quantidade: equipamentosValidos, precoUnit: e.maoDeObra.porEquipamento > 0 ? arred2(e.maoDeObra.porEquipamento) : null, tipo: 'servico' })
    if (e.maoDeObra.deslocamento > 0) linhas.push({ chave: 'mao_obra', descricao: 'Deslocamento', unidade: 'un', quantidade: 1, precoUnit: arred2(e.maoDeObra.deslocamento), tipo: 'servico' })
  }

  const totalVenda = arred2(linhas.reduce((s, l) => s + (l.precoUnit ?? 0) * l.quantidade, 0))
  const semPreco = linhas.filter((l) => l.precoUnit === null).length
  if (semPreco > 0) avisos.push(`${semPreco} linha(s) sem valor: informe o custo ou edite depois no orçamento.`)
  return { linhas, avisos, resumo: { totalVenda, mo: arred2(mo) } }
}
