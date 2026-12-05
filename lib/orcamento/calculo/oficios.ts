// Calculadora por área para pintor, gesseiro, pedreiro e serralheiro. Funções puras, sem banco e sem IA.
// ATENÇÃO: todos os rendimentos abaixo são EXEMPLOS NÃO VALIDADOS (ordem de grandeza comum no mercado).
// O usuário pode editar cada rendimento. Não há preço de exemplo: sem custo informado, a linha sai "informe o valor".

export type ChaveOficio = 'pintor' | 'gesseiro' | 'pedreiro' | 'serralheiro'

export interface MaterialOficio {
  chave: string
  nome: string
  unidade: string
  /** quantidade de material por 1 unidade da base (m² ou m), por demão quando `porDemao` */
  rendimento: number
  porDemao?: boolean
}

export interface DefOficio {
  nome: string
  baseRotulo: string      // o que o usuário mede
  baseUnidade: 'm²' | 'm'
  usaDemaos: boolean
  materiais: MaterialOficio[]
  maoDeObraRotulo: string
}

export const OFICIOS: Record<ChaveOficio, DefOficio> = {
  pintor: {
    nome: 'Pintura', baseRotulo: 'Área a pintar', baseUnidade: 'm²', usaDemaos: true, maoDeObraRotulo: 'Mão de obra por m²',
    materiais: [
      { chave: 'tinta', nome: 'Tinta', unidade: 'L', rendimento: 0.1, porDemao: true },
      { chave: 'selador', nome: 'Selador/fundo', unidade: 'L', rendimento: 0.1 },
      { chave: 'massa', nome: 'Massa corrida', unidade: 'kg', rendimento: 0.4 },
      { chave: 'lixa', nome: 'Lixa', unidade: 'un', rendimento: 0.05 },
      { chave: 'fita', nome: 'Fita crepe', unidade: 'm', rendimento: 0.5 },
    ],
  },
  gesseiro: {
    nome: 'Forro/parede de gesso', baseRotulo: 'Área do forro/parede', baseUnidade: 'm²', usaDemaos: false, maoDeObraRotulo: 'Mão de obra por m²',
    materiais: [
      { chave: 'placa', nome: 'Placa de gesso acartonado', unidade: 'm²', rendimento: 1 },
      { chave: 'perfil', nome: 'Perfis metálicos', unidade: 'm', rendimento: 3 },
      { chave: 'parafuso', nome: 'Parafusos', unidade: 'un', rendimento: 18 },
      { chave: 'massa', nome: 'Massa para juntas', unidade: 'kg', rendimento: 0.5 },
      { chave: 'fita', nome: 'Fita para juntas', unidade: 'm', rendimento: 1.5 },
    ],
  },
  pedreiro: {
    nome: 'Alvenaria (parede)', baseRotulo: 'Área de parede', baseUnidade: 'm²', usaDemaos: false, maoDeObraRotulo: 'Mão de obra por m²',
    materiais: [
      { chave: 'bloco', nome: 'Blocos/tijolos', unidade: 'un', rendimento: 25 },
      { chave: 'argamassa', nome: 'Argamassa de assentamento', unidade: 'kg', rendimento: 12 },
      { chave: 'cimento', nome: 'Cimento (reboco)', unidade: 'kg', rendimento: 4 },
      { chave: 'areia', nome: 'Areia', unidade: 'kg', rendimento: 25 },
    ],
  },
  serralheiro: {
    nome: 'Portão/grade (metalon)', baseRotulo: 'Área do portão/grade', baseUnidade: 'm²', usaDemaos: false, maoDeObraRotulo: 'Mão de obra por m²',
    materiais: [
      { chave: 'metalon', nome: 'Metalon/barras', unidade: 'm', rendimento: 8 },
      { chave: 'chapa', nome: 'Chapa/enchimento', unidade: 'm²', rendimento: 0.3 },
      { chave: 'solda', nome: 'Eletrodo/arame de solda', unidade: 'kg', rendimento: 0.15 },
      { chave: 'fundo', nome: 'Fundo/tinta anticorrosiva', unidade: 'L', rendimento: 0.15, porDemao: true },
      { chave: 'dobradica', nome: 'Dobradiças/fechadura (kit)', unidade: 'un', rendimento: 0.25 },
    ],
  },
}

export const AVISO_OFICIOS = 'Os rendimentos são exemplos não validados e podem ser editados: confira antes de usar. Estimativa; não substitui medição no local.'

export interface EntradaOficio {
  oficio: ChaveOficio
  base: number
  demaos: number
  perdaPct: number
  margemPct: number
  /** rendimento editado pelo usuário, por chave; ausente = padrão */
  rendimentos?: Partial<Record<string, number>>
  /** seu custo por unidade do material */
  custos?: Partial<Record<string, number>>
  maoDeObraPorBase: number
  deslocamento: number
}

export interface LinhaOficio {
  descricao: string
  unidade: string
  quantidade: number
  precoUnit: number | null
  tipo: 'produto' | 'servico'
}

const r2 = (n: number) => Math.round(n * 100) / 100

export function calcularOficio(e: EntradaOficio) {
  const def = OFICIOS[e.oficio]
  const linhas: LinhaOficio[] = []
  const avisos: string[] = []
  const margem = 1 + e.margemPct / 100
  const demaos = def.usaDemaos ? Math.max(1, Math.round(e.demaos)) : 1

  if (e.base <= 0) return { linhas, avisos: ['Informe a medida.'], totalVenda: 0, semValor: 0 }

  for (const m of def.materiais) {
    const rend = e.rendimentos?.[m.chave] ?? m.rendimento
    if (!(rend > 0)) continue
    const fator = m.porDemao ? demaos : 1
    const bruto = e.base * rend * fator * (1 + Math.max(0, e.perdaPct) / 100)
    // unidades inteiras para itens contados; 2 casas para o resto
    const quantidade = m.unidade === 'un' ? Math.ceil(bruto - 1e-9) : r2(bruto)
    const custo = e.custos?.[m.chave]
    const tem = typeof custo === 'number' && custo > 0
    linhas.push({ descricao: m.nome, unidade: m.unidade, quantidade, precoUnit: tem ? r2(custo * margem) : null, tipo: 'produto' })
  }
  if (e.maoDeObraPorBase > 0) {
    linhas.push({ descricao: `${def.nome} (mão de obra)`, unidade: def.baseUnidade, quantidade: r2(e.base), precoUnit: r2(e.maoDeObraPorBase), tipo: 'servico' })
  } else {
    avisos.push('Informe a mão de obra para ela entrar no orçamento.')
  }
  if (e.deslocamento > 0) linhas.push({ descricao: 'Deslocamento', unidade: 'un', quantidade: 1, precoUnit: r2(e.deslocamento), tipo: 'servico' })

  const semValor = linhas.filter((l) => l.precoUnit === null).length
  if (semValor > 0) avisos.push(`${semValor} item(ns) sem custo: informe o valor antes de enviar.`)
  const totalVenda = r2(linhas.reduce((s, l) => s + (l.precoUnit ?? 0) * l.quantidade, 0))
  return { linhas, avisos, totalVenda, semValor }
}
