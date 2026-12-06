// DRE gerencial (regime de caixa) — lógica pura, sem acesso a banco.
// NÃO é um DRE contábil: não há competência, impostos sobre vendas, depreciação nem provisões nos dados do app.
// Só soma o que existe e diz claramente o que não existe.

export type GrupoDre = 'deducoes' | 'custos' | 'despesas' | 'financeiro' | 'fora'

export const GRUPOS_DRE: { id: GrupoDre; rotulo: string; ajuda: string }[] = [
  { id: 'deducoes', rotulo: 'Deduções (impostos sobre vendas)', ajuda: 'Impostos e taxas que incidem sobre a venda (DAS, ICMS, ISS…)' },
  { id: 'custos', rotulo: 'Custos (mercadoria, matéria-prima, serviços)', ajuda: 'O que custou para entregar o que foi vendido' },
  { id: 'despesas', rotulo: 'Despesas operacionais', ajuda: 'Aluguel, salários, energia, marketing, contador…' },
  { id: 'financeiro', rotulo: 'Despesas financeiras', ajuda: 'Juros, tarifas bancárias, IOF, multas' },
  { id: 'fora', rotulo: 'Fora do resultado (investimento / retirada)', ajuda: 'Compra de equipamento, retirada de sócio, empréstimo: não é despesa do período' },
]

function normalizar(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

const REGRAS: [GrupoDre, RegExp][] = [
  ['deducoes', /(\b(imposto|impostos|tributo|tributos|icms|iss|pis|cofins|simples|irpj|csll)\b|(^|\()das(\)|$| simples| mei))/],
  // taxa de cartão e aluguel de maquininha são despesa financeira (vêm antes de "fora", que tem "maquina")
  ['financeiro', /(juros|tarifa|bancari|iof|multa|encargo|taxa de cartao|taxa cartao|maquininha|maquina de cartao|financeir)/],
  // só compra/aquisição de bem e retirada de sócio ficam fora do resultado; manutenção de equipamento é despesa
  ['fora', /(^(equipamentos?|maquinas?|maquinarios?|veiculos?|moveis|computadores?)$|investiment|(compra|aquisicao) (de |do |da )?(equipament|maquin|veiculo|movel|moveis|computador|imovel)|imobilizad|retirada|distribuicao de lucro|dividendo|emprestimo|financiamento principal|pro.?labore socio)/],
  ['custos', /(mercadoria|fornecedor|materia.?prima|insumo|cmv|cpv|custo|compra de produto|revenda|embalagem|frete sobre compra)/],
]

/** Sugestão automática pelo nome da categoria. Tudo que não casar vira despesa operacional. */
export function sugerirGrupo(categoria: string): GrupoDre {
  const n = normalizar(categoria)
  for (const [g, re] of REGRAS) if (re.test(n)) return g
  return 'despesas'
}

export type Mapa = Record<string, GrupoDre>

export function grupoDe(categoria: string, mapa: Mapa): GrupoDre {
  return mapa[categoria] ?? sugerirGrupo(categoria)
}

export interface SaidaCat { categoria: string; valor: number }
export type Agrupado = Record<GrupoDre, { total: number; itens: { nome: string; valor: number }[] }>

export function agruparSaidas(saidas: SaidaCat[], mapa: Mapa): Agrupado {
  const r: Agrupado = { deducoes: vazio(), custos: vazio(), despesas: vazio(), financeiro: vazio(), fora: vazio() }
  const porCat = new Map<string, number>()
  for (const s of saidas) porCat.set(s.categoria, (porCat.get(s.categoria) ?? 0) + s.valor)
  for (const [nome, valor] of porCat) {
    const g = r[grupoDe(nome, mapa)]
    g.total += valor
    g.itens.push({ nome, valor })
  }
  for (const g of Object.values(r)) g.itens.sort((a, b) => b.valor - a.valor)
  return r
}
function vazio() { return { total: 0, itens: [] as { nome: string; valor: number }[] } }

export interface LinhaDre {
  id: string
  rotulo: string
  valor: number
  anterior: number
  tipo: 'item' | 'subtotal' | 'total' | 'info'
  /** linha que o app não consegue apurar: mostra "não apurado" em vez de R$ 0,00 */
  naoApurado?: boolean
  nota?: string
  filhos?: { rotulo: string; valor: number; anterior: number }[]
}

function filhosJuntos(a: Agrupado['custos'], p: Agrupado['custos']) {
  const nomes = new Set([...a.itens.map((i) => i.nome), ...p.itens.map((i) => i.nome)])
  return [...nomes].map((nome) => ({
    rotulo: nome,
    valor: a.itens.find((i) => i.nome === nome)?.valor ?? 0,
    anterior: p.itens.find((i) => i.nome === nome)?.valor ?? 0,
  })).sort((x, y) => y.valor - x.valor || y.anterior - x.anterior)
}

/** PRO/PREMIUM: receita = recebimentos; saídas agrupadas por categoria → bloco do DRE. */
export type RegimeDre = 'caixa' | 'competencia'

export interface CmvReal { a: number; p: number; usar: boolean }

export function montarDrePro(a: { receita: number; saidas: SaidaCat[] }, p: { receita: number; saidas: SaidaCat[] }, mapa: Mapa, regime: RegimeDre = 'caixa', cmv?: CmvReal): LinhaDre[] {
  const comp = regime === 'competencia'
  const ga = agruparSaidas(a.saidas, mapa), gp = agruparSaidas(p.saidas, mapa)
  // Com CMV real, o custo do resultado é o custo dos lotes vendidos; o que foi pago como custo sai do resultado
  // (senão a mesma mercadoria seria contada na compra e na venda).
  const pagoA = ga.custos.total, pagoP = gp.custos.total
  if (cmv?.usar) {
    ga.custos = { total: cmv.a, itens: [] }
    gp.custos = { total: cmv.p, itens: [] }
  }
  const ra = a.receita, rp = p.receita
  const liqA = ra - ga.deducoes.total, liqP = rp - gp.deducoes.total
  const lbA = liqA - ga.custos.total, lbP = liqP - gp.custos.total
  const opA = lbA - ga.despesas.total, opP = lbP - gp.despesas.total
  const resA = opA - ga.financeiro.total, resP = opP - gp.financeiro.total
  return [
    { id: 'receita', rotulo: comp ? 'Receita bruta (competência)' : 'Receita bruta (recebida)', valor: ra, anterior: rp, tipo: 'item', nota: comp ? 'Valor total das contas a receber (exceto canceladas) + receitas lançadas, pela data de competência, mesmo que ainda não recebido.' : 'Parcelas a receber baixadas + receitas lançadas, pela data do recebimento.' },
    { id: 'deducoes', rotulo: '(−) Deduções e impostos sobre vendas', valor: ga.deducoes.total, anterior: gp.deducoes.total, tipo: 'item', filhos: filhosJuntos(ga.deducoes, gp.deducoes), nota: 'Só aparece o que você pagou em categorias classificadas como deduções. Os impostos das notas emitidas não são ligados às vendas.' },
    { id: 'liquida', rotulo: '= Receita líquida', valor: liqA, anterior: liqP, tipo: 'subtotal' },
    cmv?.usar
      ? { id: 'custos', rotulo: '(−) Custo da mercadoria vendida (CMV)', valor: ga.custos.total, anterior: gp.custos.total, tipo: 'item', nota: 'Custo real dos lotes vendidos no PDV (quantidade × custo do lote), exceto vendas canceladas. Não inclui vendas feitas só por nota fiscal nem custos de serviços.' }
      : { id: 'custos', rotulo: '(−) Custos (mercadoria e serviços)', valor: ga.custos.total, anterior: gp.custos.total, tipo: 'item', filhos: filhosJuntos(ga.custos, gp.custos), nota: comp ? 'Contas a pagar classificadas como custo, pela data de competência. Não é o custo do que foi vendido (CMV).' : 'Pagamentos classificados como custo. É o que foi pago no período, não o custo do que foi vendido.' },
    { id: 'bruto', rotulo: '= Lucro bruto', valor: lbA, anterior: lbP, tipo: 'subtotal' },
    { id: 'despesas', rotulo: '(−) Despesas operacionais', valor: ga.despesas.total, anterior: gp.despesas.total, tipo: 'item', filhos: filhosJuntos(ga.despesas, gp.despesas) },
    { id: 'operacional', rotulo: '= Resultado operacional', valor: opA, anterior: opP, tipo: 'subtotal' },
    { id: 'financeiro', rotulo: '(−) Despesas financeiras', valor: ga.financeiro.total, anterior: gp.financeiro.total, tipo: 'item', filhos: filhosJuntos(ga.financeiro, gp.financeiro), nota: 'Receitas financeiras (rendimentos) não são registradas no app.' },
    { id: 'resultado', rotulo: '= Resultado do período', valor: resA, anterior: resP, tipo: 'total' },
    { id: 'fora', rotulo: 'Fora do resultado (investimentos e retiradas)', valor: ga.fora.total, anterior: gp.fora.total, tipo: 'info', filhos: filhosJuntos(ga.fora, gp.fora), nota: 'Saiu do caixa, mas não entra no resultado.' },
    ...(cmv?.usar ? [{ id: 'compras', rotulo: 'Fora do resultado: compras e custos pagos', valor: pagoA, anterior: pagoP, tipo: 'info' as const, nota: 'Pago como custo no período. Não entra no resultado porque o custo vem do CMV real.' }] : []),
    { id: 'deprec', rotulo: 'Depreciação e provisões', valor: 0, anterior: 0, tipo: 'info', naoApurado: true, nota: 'Não apurado: o app não registra bens nem provisões.' },
  ]
}

export interface EntradaIntro { vendas: number; outrasReceitas: number; cmv: number; despesas: number; comprasMercadoria: number }

/** Intro: vendas pela data da venda (inclui fiado); custo vem do lote vendido; despesas = contas pagas lançadas manualmente. */
export function montarDreIntro(a: EntradaIntro, p: EntradaIntro): LinhaDre[] {
  const recA = a.vendas + a.outrasReceitas, recP = p.vendas + p.outrasReceitas
  const lbA = recA - a.cmv, lbP = recP - p.cmv
  const resA = lbA - a.despesas, resP = lbP - p.despesas
  return [
    { id: 'vendas', rotulo: 'Vendas (data da venda, inclui fiado)', valor: a.vendas, anterior: p.vendas, tipo: 'item', nota: 'Vendas concluídas. O fiado conta na data da venda, mesmo antes de ser recebido.' },
    { id: 'outras', rotulo: 'Outras receitas recebidas', valor: a.outrasReceitas, anterior: p.outrasReceitas, tipo: 'item', nota: 'Contas a receber lançadas manualmente e baixadas no período. O fiado recebido não entra aqui (já está nas vendas).' },
    { id: 'receita', rotulo: '= Receita bruta', valor: recA, anterior: recP, tipo: 'subtotal' },
    { id: 'deducoes', rotulo: '(−) Deduções e impostos sobre vendas', valor: 0, anterior: 0, tipo: 'info', naoApurado: true, nota: 'Não apurado: o Intro não registra impostos sobre vendas.' },
    { id: 'cmv', rotulo: '(−) Custo da mercadoria vendida (CMV)', valor: a.cmv, anterior: p.cmv, tipo: 'item', nota: 'Soma do custo dos lotes realmente vendidos (quantidade × custo do lote), exceto vendas canceladas.' },
    { id: 'bruto', rotulo: '= Lucro bruto', valor: lbA, anterior: lbP, tipo: 'subtotal' },
    { id: 'despesas', rotulo: '(−) Despesas pagas', valor: a.despesas, anterior: p.despesas, tipo: 'item', nota: 'Contas a pagar lançadas manualmente e pagas no período, pela data do pagamento. O Intro não tem categoria nas despesas, então não há detalhe por tipo.' },
    { id: 'resultado', rotulo: '= Resultado do período', valor: resA, anterior: resP, tipo: 'total' },
    { id: 'compras', rotulo: 'Fora do resultado: compras de mercadoria e acertos pagos', valor: a.comprasMercadoria, anterior: p.comprasMercadoria, tipo: 'info', nota: 'Saiu do caixa para repor estoque. Não é despesa: o custo entra no CMV quando a mercadoria é vendida.' },
    { id: 'deprec', rotulo: 'Depreciação e provisões', valor: 0, anterior: 0, tipo: 'info', naoApurado: true, nota: 'Não apurado: o app não registra bens nem provisões.' },
  ]
}

/** Percentual do valor sobre a base; null quando a base é zero (não inventa 0%). */
export function pctDe(valor: number, base: number): number | null {
  return base ? (valor / base) * 100 : null
}
