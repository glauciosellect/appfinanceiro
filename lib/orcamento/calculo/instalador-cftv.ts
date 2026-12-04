// Motor de cálculo do instalador de CFTV/alarme. Funções puras, sem banco e sem IA.
// ATENÇÃO: todos os valores de PADROES_CFTV e PRECOS_EXEMPLO são SUGESTÕES para o Chefe corrigir.
// Nada aqui foi confirmado como regra técnica nem como preço real.

export type TipoCamera = 'analogica' | 'ip'

export interface CameraEntrada { nome?: string; distanciaM: number }

export interface AlarmeEntrada {
  sensoresPresenca: number
  sensoresAbertura: number
  sensoresOutros: number
  sirene: boolean
  teclado: boolean
  semFio: boolean
  /** metros médios de fio por sensor (só quando ligado por fio) */
  fioPorSensorM: number
}

export interface MaoDeObra { porCamera: number; porSensor: number; porMetroCabo: number; deslocamento: number }

export interface ParametrosCftv {
  folgaPct: number
  sobraM: number
  /** só vende cabo por rolo inteiro quando > 0 (metros por rolo); 0 = vende por metro */
  roloM: number
  bitrateMbps: number
  horasDia: number
  dias: number
  /** % do tempo que realmente grava (100 = contínua; menos = por movimento) */
  gravacaoPct: number
  consumoCameraA: number
  folgaFontePct: number
  limiteTrechoIpM: number
  modelosGravadorCanais: number[]
  discosTb: number[]
  fontesA: number[]
  portasSwitchPoe: number[]
  centraisZonas: number[]
  margemPct: number
  maoDeObra: MaoDeObra
}

export interface EntradaCftv {
  tipoCamera: TipoCamera
  cameras: CameraEntrada[]
  alarme?: AlarmeEntrada
  parametros: ParametrosCftv
  /** preço de CUSTO por item (chave = ChaveMaterial). Faltando = linha sem preço. */
  custos: Partial<Record<ChaveMaterial, number>>
}

export type ChaveMaterial =
  | 'camera' | 'gravador' | 'hd' | 'cabo' | 'fonte' | 'switch_poe'
  | 'conector_bnc' | 'conector_p4' | 'conector_rj45' | 'caixa_suporte'
  | 'central_alarme' | 'sensor_presenca' | 'sensor_abertura' | 'sensor_outro'
  | 'sirene' | 'teclado' | 'bateria' | 'fio_alarme'

export interface LinhaCalculada {
  chave: ChaveMaterial | 'mao_obra'
  grupo: 'Câmeras' | 'Gravação' | 'Cabeamento' | 'Energia' | 'Alarme' | 'Mão de obra'
  descricao: string
  unidade: string
  quantidade: number
  custoUnit: number | null
  /** preço de venda unitário já com margem; null = informe o valor */
  precoUnit: number | null
  tipo: 'produto' | 'servico'
}

export interface ResultadoCftv {
  linhas: LinhaCalculada[]
  avisos: string[]
  resumo: {
    caboTotalM: number
    hdNecessarioGb: number
    hdSugeridoTb: number | null
    canaisGravador: number | null
    custoMaterial: number
    totalMaoDeObra: number
    totalVenda: number
    linhasSemPreco: number
  }
}

export const AVISO_ESTIMATIVA = 'Estimativa de orçamento; não substitui projeto técnico.'

/** Sugestões iniciais. O Chefe confere e ajusta; o usuário também pode mudar na tela. */
export const PADROES_CFTV: ParametrosCftv = {
  folgaPct: 10,
  sobraM: 3,
  roloM: 0,
  bitrateMbps: 2,
  horasDia: 24,
  dias: 15,
  gravacaoPct: 100,
  consumoCameraA: 0.5,
  folgaFontePct: 20,
  limiteTrechoIpM: 100,
  modelosGravadorCanais: [4, 8, 16, 32],
  discosTb: [1, 2, 4, 6, 8, 10],
  fontesA: [5, 10, 20],
  portasSwitchPoe: [4, 8, 16, 24],
  centraisZonas: [4, 8, 16, 32],
  margemPct: 30,
  maoDeObra: { porCamera: 0, porSensor: 0, porMetroCabo: 0, deslocamento: 0 },
}

export const PADROES_ALARME: AlarmeEntrada = {
  sensoresPresenca: 0, sensoresAbertura: 0, sensoresOutros: 0,
  sirene: true, teclado: true, semFio: false, fioPorSensorM: 15,
}

/** Qualidade → bitrate por câmera (Mbps). Valores de exemplo. */
export const QUALIDADE_BITRATE = { baixa: 1, media: 2, alta: 4 } as const

export const ROTULO_MATERIAL: Record<ChaveMaterial, { nome: string; unidade: string }> = {
  camera: { nome: 'Câmera', unidade: 'un' },
  gravador: { nome: 'Gravador (DVR/NVR)', unidade: 'un' },
  hd: { nome: 'HD de gravação', unidade: 'un' },
  cabo: { nome: 'Cabo', unidade: 'm' },
  fonte: { nome: 'Fonte de alimentação', unidade: 'un' },
  switch_poe: { nome: 'Switch PoE', unidade: 'un' },
  conector_bnc: { nome: 'Conector BNC', unidade: 'un' },
  conector_p4: { nome: 'Conector P4', unidade: 'un' },
  conector_rj45: { nome: 'Conector RJ45', unidade: 'un' },
  caixa_suporte: { nome: 'Caixa/suporte de câmera', unidade: 'un' },
  central_alarme: { nome: 'Central de alarme', unidade: 'un' },
  sensor_presenca: { nome: 'Sensor de presença', unidade: 'un' },
  sensor_abertura: { nome: 'Sensor de abertura', unidade: 'un' },
  sensor_outro: { nome: 'Sensor (outros)', unidade: 'un' },
  sirene: { nome: 'Sirene', unidade: 'un' },
  teclado: { nome: 'Teclado do alarme', unidade: 'un' },
  bateria: { nome: 'Bateria da central', unidade: 'un' },
  fio_alarme: { nome: 'Fio do alarme', unidade: 'm' },
}

/** PREÇOS DE EXEMPLO (custo). Só para a tela vir preenchida; o Chefe troca pelos reais. */
export const CUSTOS_EXEMPLO: Record<ChaveMaterial, number> = {
  camera: 120, gravador: 450, hd: 350, cabo: 4, fonte: 60, switch_poe: 280,
  conector_bnc: 4, conector_p4: 3, conector_rj45: 2, caixa_suporte: 15,
  central_alarme: 220, sensor_presenca: 60, sensor_abertura: 30, sensor_outro: 40,
  sirene: 35, teclado: 90, bateria: 70, fio_alarme: 2,
}

const arred2 = (n: number) => Math.round(n * 100) / 100

/** menor valor da lista que atende `necessario`; null se nenhum atende */
export function menorModelo(lista: number[], necessario: number): number | null {
  const ord = [...lista].sort((a, b) => a - b)
  return ord.find((v) => v >= necessario) ?? null
}

export function caboPorCamera(distanciaM: number, folgaPct: number, sobraM: number): number {
  return distanciaM * (1 + folgaPct / 100) + sobraM
}

/** 1 Mbps ≈ 0,45 GB por hora (conta de unidade: 1 Mb/s × 3600 s ÷ 8 ÷ 1000). */
export function hdNecessarioGb(cameras: number, bitrateMbps: number, horasDia: number, dias: number, gravacaoPct = 100): number {
  return cameras * bitrateMbps * 0.45 * horasDia * dias * (gravacaoPct / 100)
}

export function calcularCftv(entrada: EntradaCftv): ResultadoCftv {
  const { tipoCamera, cameras, alarme, parametros: p, custos } = entrada
  const avisos: string[] = []
  const linhas: LinhaCalculada[] = []
  const n = cameras.length
  const ip = tipoCamera === 'ip'
  const margem = 1 + p.margemPct / 100

  function material(chave: ChaveMaterial, grupo: LinhaCalculada['grupo'], quantidade: number, descricao?: string, unidade?: string) {
    if (quantidade <= 0) return
    const r = ROTULO_MATERIAL[chave]
    const custo = custos[chave]
    const tem = typeof custo === 'number' && custo > 0
    linhas.push({
      chave, grupo, descricao: descricao ?? r.nome, unidade: unidade ?? r.unidade,
      quantidade, custoUnit: tem ? custo : null,
      precoUnit: tem ? arred2(custo * margem) : null, tipo: 'produto',
    })
  }

  // Cabo
  const caboTotal = Math.ceil(cameras.reduce((s, c) => s + caboPorCamera(Math.max(0, c.distanciaM), p.folgaPct, p.sobraM), 0))
  const nomeCabo = ip ? 'Cabo de rede UTP' : 'Cabo coaxial'
  if (n > 0) {
    if (p.roloM > 0) {
      const rolos = Math.ceil(caboTotal / p.roloM)
      material('cabo', 'Cabeamento', rolos, `${nomeCabo} (rolo de ${p.roloM} m)`, 'rolo')
    } else {
      material('cabo', 'Cabeamento', caboTotal, nomeCabo, 'm')
    }
  }
  if (ip) {
    cameras.forEach((c, i) => {
      if (c.distanciaM > p.limiteTrechoIpM) {
        avisos.push(`Câmera ${c.nome?.trim() || i + 1}: trecho de ${c.distanciaM} m passa de ${p.limiteTrechoIpM} m (limite padrão de cabo de rede). Confira com o Chefe antes de fechar.`)
      }
    })
  }

  // Câmeras e acessórios
  material('camera', 'Câmeras', n, ip ? 'Câmera IP' : 'Câmera analógica HD')
  material('caixa_suporte', 'Câmeras', n)
  if (ip) material('conector_rj45', 'Cabeamento', n * 2)
  else { material('conector_bnc', 'Cabeamento', n * 2); material('conector_p4', 'Cabeamento', n) }

  // Gravador
  let canais: number | null = null
  if (n > 0) {
    canais = menorModelo(p.modelosGravadorCanais, n)
    if (canais === null) {
      const maior = Math.max(...p.modelosGravadorCanais)
      const qtd = Math.ceil(n / maior)
      avisos.push(`${n} câmeras passam do maior gravador cadastrado (${maior} canais): usei ${qtd} gravadores.`)
      canais = maior
      material('gravador', 'Gravação', qtd, `Gravador ${maior} canais`)
    } else {
      material('gravador', 'Gravação', 1, `Gravador ${canais} canais`)
    }
  }

  // HD
  const gb = hdNecessarioGb(n, p.bitrateMbps, p.horasDia, p.dias, p.gravacaoPct)
  let hdTb: number | null = null
  if (n > 0) {
    const tb = gb / 1000
    hdTb = menorModelo(p.discosTb, tb)
    if (hdTb === null) {
      const maior = Math.max(...p.discosTb)
      const qtd = Math.ceil(tb / maior)
      avisos.push(`Precisa de ${Math.ceil(tb)} TB: passa do maior HD cadastrado (${maior} TB). Usei ${qtd} discos (confira se o gravador aceita).`)
      material('hd', 'Gravação', qtd, `HD ${maior} TB`)
      hdTb = maior
    } else {
      material('hd', 'Gravação', 1, `HD ${hdTb} TB`)
    }
  }

  // Energia
  if (n > 0) {
    if (ip) {
      const portas = menorModelo(p.portasSwitchPoe, n + 1)
      if (portas === null) {
        avisos.push(`Precisa de ${n + 1} portas PoE: passa do maior switch cadastrado. Defina o switch manualmente.`)
      } else {
        material('switch_poe', 'Energia', 1, `Switch PoE ${portas} portas`)
      }
    } else {
      const amperes = n * p.consumoCameraA * (1 + p.folgaFontePct / 100)
      const fonte = menorModelo(p.fontesA, amperes)
      if (fonte === null) {
        const maior = Math.max(...p.fontesA)
        const qtd = Math.ceil(amperes / maior)
        material('fonte', 'Energia', qtd, `Fonte ${maior} A`)
        avisos.push(`Consumo estimado de ${amperes.toFixed(1)} A: usei ${qtd} fontes de ${maior} A.`)
      } else {
        material('fonte', 'Energia', 1, `Fonte ${fonte} A`)
      }
    }
  }

  // Alarme
  let sensores = 0
  if (alarme) {
    sensores = alarme.sensoresPresenca + alarme.sensoresAbertura + alarme.sensoresOutros
    if (sensores > 0) {
      const zonas = menorModelo(p.centraisZonas, sensores)
      if (zonas === null) {
        avisos.push(`${sensores} sensores passam da maior central cadastrada. Defina a central manualmente.`)
      } else {
        material('central_alarme', 'Alarme', 1, `Central de alarme ${zonas} zonas`)
        material('bateria', 'Alarme', 1)
      }
      material('sensor_presenca', 'Alarme', alarme.sensoresPresenca)
      material('sensor_abertura', 'Alarme', alarme.sensoresAbertura)
      material('sensor_outro', 'Alarme', alarme.sensoresOutros)
      if (alarme.sirene) material('sirene', 'Alarme', 1)
      if (alarme.teclado) material('teclado', 'Alarme', 1)
      if (!alarme.semFio) material('fio_alarme', 'Alarme', Math.ceil(sensores * alarme.fioPorSensorM * (1 + p.folgaPct / 100)))
    }
  }

  // Mão de obra (valor que o usuário informa; sem valor = linha não aparece)
  const mo = p.maoDeObra
  function servico(descricao: string, quantidade: number, unit: number, unidade = 'un') {
    if (quantidade <= 0 || unit <= 0) return
    linhas.push({ chave: 'mao_obra', grupo: 'Mão de obra', descricao, unidade, quantidade, custoUnit: null, precoUnit: arred2(unit), tipo: 'servico' })
  }
  servico('Instalação de câmera', n, mo.porCamera)
  servico('Instalação de sensor de alarme', sensores, mo.porSensor)
  servico('Passagem de cabo', caboTotal, mo.porMetroCabo, 'm')
  servico('Deslocamento', 1, mo.deslocamento)

  const custoMaterial = arred2(linhas.filter((l) => l.chave !== 'mao_obra').reduce((s, l) => s + (l.custoUnit ?? 0) * l.quantidade, 0))
  const totalMaoDeObra = arred2(linhas.filter((l) => l.chave === 'mao_obra').reduce((s, l) => s + (l.precoUnit ?? 0) * l.quantidade, 0))
  const totalVenda = arred2(linhas.reduce((s, l) => s + (l.precoUnit ?? 0) * l.quantidade, 0))
  const linhasSemPreco = linhas.filter((l) => l.precoUnit === null).length
  if (linhasSemPreco > 0) avisos.push(`${linhasSemPreco} item(ns) sem preço: informe o valor antes de enviar.`)

  return {
    linhas, avisos,
    resumo: {
      caboTotalM: caboTotal, hdNecessarioGb: arred2(gb), hdSugeridoTb: hdTb, canaisGravador: canais,
      custoMaterial, totalMaoDeObra, totalVenda, linhasSemPreco,
    },
  }
}
