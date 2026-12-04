// Motor de cálculo do eletricista (residencial simples). Funções puras, sem banco e sem IA.
// ATENÇÃO: TUDO aqui é EXEMPLO NÃO VALIDADO. Bitola de fio, disjuntor, pontos por circuito e
// reservas precisam ser revisados pelo Chefe (eletricista) antes de qualquer uso real.

export interface EntradaEletrica {
  pontosLuz: number
  tomadasUso: number          // TUG
  tomadasEspecificas: number  // TUE (chuveiro, ar-condicionado...), 1 circuito cada
  interruptores: number
  distanciaQuadroM: number    // distância média dos pontos ao quadro
  perdaPct: number
  parametros: ParametrosEletrica
  custos: Partial<Record<ChaveEletrica, number>>
  margemPct: number
  maoDeObra: { porPonto: number; deslocamento: number }
}

export interface ParametrosEletrica {
  pontosPorCircuitoLuz: number
  pontosPorCircuitoTug: number
  bitolaLuzMm2: number
  bitolaTugMm2: number
  bitolaTueMm2: number
  disjuntorLuzA: number
  disjuntorTugA: number
  disjuntorTueA: number
  reservaQuadroPct: number
  modulosQuadro: number[]
}

export type ChaveEletrica =
  | 'fio_luz' | 'fio_tug' | 'fio_tue' | 'disjuntor_luz' | 'disjuntor_tug' | 'disjuntor_tue'
  | 'dr' | 'quadro' | 'ponto_luz' | 'tomada' | 'tomada_especifica' | 'interruptor' | 'eletroduto'

export const ROTULO_ELETRICA: Record<ChaveEletrica, { nome: string; unidade: string }> = {
  fio_luz: { nome: 'Fio (iluminação)', unidade: 'm' },
  fio_tug: { nome: 'Fio (tomadas)', unidade: 'm' },
  fio_tue: { nome: 'Fio (uso específico)', unidade: 'm' },
  disjuntor_luz: { nome: 'Disjuntor (iluminação)', unidade: 'un' },
  disjuntor_tug: { nome: 'Disjuntor (tomadas)', unidade: 'un' },
  disjuntor_tue: { nome: 'Disjuntor (uso específico)', unidade: 'un' },
  dr: { nome: 'Interruptor DR', unidade: 'un' },
  quadro: { nome: 'Quadro de distribuição', unidade: 'un' },
  ponto_luz: { nome: 'Ponto de luz (acabamento)', unidade: 'un' },
  tomada: { nome: 'Tomada', unidade: 'un' },
  tomada_especifica: { nome: 'Tomada específica', unidade: 'un' },
  interruptor: { nome: 'Interruptor', unidade: 'un' },
  eletroduto: { nome: 'Eletroduto', unidade: 'm' },
}

/** Exemplos para a tela vir preenchida. NÃO são regra técnica. */
export const PADROES_ELETRICA: ParametrosEletrica = {
  pontosPorCircuitoLuz: 10,
  pontosPorCircuitoTug: 8,
  bitolaLuzMm2: 1.5,
  bitolaTugMm2: 2.5,
  bitolaTueMm2: 4,
  disjuntorLuzA: 10,
  disjuntorTugA: 20,
  disjuntorTueA: 32,
  reservaQuadroPct: 20,
  modulosQuadro: [12, 18, 24, 36, 44],
}

export const CUSTOS_ELETRICA_EXEMPLO: Record<ChaveEletrica, number> = {
  fio_luz: 2.5, fio_tug: 4, fio_tue: 7, disjuntor_luz: 12, disjuntor_tug: 14, disjuntor_tue: 22,
  dr: 140, quadro: 90, ponto_luz: 6, tomada: 12, tomada_especifica: 18, interruptor: 10, eletroduto: 3,
}

export const AVISO_ELETRICA = 'Valores de exemplo não validados: confira bitola, disjuntor e circuitos antes de usar. Estimativa; não substitui projeto técnico.'

export interface LinhaEletrica {
  chave: ChaveEletrica | 'mao_obra'
  descricao: string
  unidade: string
  quantidade: number
  precoUnit: number | null
  tipo: 'produto' | 'servico'
}

const arred2 = (n: number) => Math.round(n * 100) / 100
const circuitos = (pontos: number, porCircuito: number) => (pontos > 0 ? Math.ceil(pontos / Math.max(1, porCircuito)) : 0)

export function calcularEletrica(e: EntradaEletrica) {
  const p = e.parametros
  const margem = 1 + e.margemPct / 100
  const linhas: LinhaEletrica[] = []
  const avisos: string[] = []
  const fator = e.distanciaQuadroM * (1 + e.perdaPct / 100)

  function mat(chave: ChaveEletrica, quantidade: number, descricao?: string) {
    if (quantidade <= 0) return
    const custo = e.custos[chave]
    const tem = typeof custo === 'number' && custo > 0
    linhas.push({
      chave, descricao: descricao ?? ROTULO_ELETRICA[chave].nome, unidade: ROTULO_ELETRICA[chave].unidade,
      quantidade, precoUnit: tem ? arred2(custo * margem) : null, tipo: 'produto',
    })
  }

  const cLuz = circuitos(e.pontosLuz, p.pontosPorCircuitoLuz)
  const cTug = circuitos(e.tomadasUso, p.pontosPorCircuitoTug)
  const cTue = Math.max(0, e.tomadasEspecificas)
  const totalCircuitos = cLuz + cTug + cTue

  // cada ponto puxa fase + neutro + terra (3 condutores) até o quadro
  mat('fio_luz', Math.ceil((e.pontosLuz + e.interruptores) * fator * 3), `Fio ${p.bitolaLuzMm2} mm² (iluminação)`)
  mat('fio_tug', Math.ceil(e.tomadasUso * fator * 3), `Fio ${p.bitolaTugMm2} mm² (tomadas)`)
  mat('fio_tue', Math.ceil(cTue * fator * 3), `Fio ${p.bitolaTueMm2} mm² (uso específico)`)
  mat('eletroduto', Math.ceil((e.pontosLuz + e.tomadasUso + cTue) * fator))
  mat('ponto_luz', e.pontosLuz)
  mat('tomada', e.tomadasUso)
  mat('tomada_especifica', cTue)
  mat('interruptor', e.interruptores)

  mat('disjuntor_luz', cLuz, `Disjuntor ${p.disjuntorLuzA} A (iluminação)`)
  mat('disjuntor_tug', cTug, `Disjuntor ${p.disjuntorTugA} A (tomadas)`)
  mat('disjuntor_tue', cTue, `Disjuntor ${p.disjuntorTueA} A (uso específico)`)

  if (totalCircuitos > 0) {
    mat('dr', 1)
    const preciso = Math.ceil((totalCircuitos + 2) * (1 + p.reservaQuadroPct / 100))
    const modulos = [...p.modulosQuadro].sort((a, b) => a - b).find((m) => m >= preciso)
    if (modulos === undefined) {
      avisos.push(`Precisa de ${preciso} módulos: passa do maior quadro cadastrado. Defina o quadro manualmente.`)
    } else {
      mat('quadro', 1, `Quadro de distribuição ${modulos} módulos`)
    }
  }

  const pontos = e.pontosLuz + e.tomadasUso + cTue + e.interruptores
  if (pontos > 0 && e.maoDeObra.porPonto > 0) {
    linhas.push({ chave: 'mao_obra', descricao: 'Instalação por ponto', unidade: 'un', quantidade: pontos, precoUnit: arred2(e.maoDeObra.porPonto), tipo: 'servico' })
  }
  if (e.maoDeObra.deslocamento > 0 && pontos > 0) {
    linhas.push({ chave: 'mao_obra', descricao: 'Deslocamento', unidade: 'un', quantidade: 1, precoUnit: arred2(e.maoDeObra.deslocamento), tipo: 'servico' })
  }

  const semPreco = linhas.filter((l) => l.precoUnit === null).length
  if (semPreco > 0) avisos.push(`${semPreco} item(ns) sem preço: informe o valor antes de enviar.`)
  const totalVenda = arred2(linhas.reduce((s, l) => s + (l.precoUnit ?? 0) * l.quantidade, 0))
  return { linhas, avisos, resumo: { circuitos: totalCircuitos, pontos, totalVenda, linhasSemPreco: semPreco } }
}
