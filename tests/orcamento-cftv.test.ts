import { describe, expect, it } from 'vitest'
import { calcularCftv, caboPorCamera, hdNecessarioGb, menorModelo, PADROES_CFTV, CUSTOS_EXEMPLO } from '@/lib/orcamento/calculo/instalador-cftv'

describe('cálculo CFTV (valores de exemplo, a validar pelo Chefe)', () => {
  it('cabo por câmera = distância × (1+folga) + sobra', () => {
    expect(caboPorCamera(30, 10, 3)).toBeCloseTo(36)
  })
  it('HD: 8 câmeras, 2 Mbps, 24 h, 15 dias', () => {
    expect(hdNecessarioGb(8, 2, 24, 15)).toBeCloseTo(2592)
  })
  it('menorModelo escolhe o menor que atende', () => {
    expect(menorModelo([4, 8, 16], 5)).toBe(8)
    expect(menorModelo([4, 8, 16], 17)).toBeNull()
  })
  it('8 câmeras IP de 30 m: cabo, gravador, HD e switch', () => {
    const r = calcularCftv({
      tipoCamera: 'ip', parametros: PADROES_CFTV, custos: CUSTOS_EXEMPLO,
      cameras: Array.from({ length: 8 }, () => ({ distanciaM: 30 })),
    })
    expect(r.resumo.caboTotalM).toBe(288)
    expect(r.resumo.canaisGravador).toBe(8)
    expect(r.resumo.hdSugeridoTb).toBe(4)
    const poe = r.linhas.find((l) => l.chave === 'switch_poe')
    expect(poe?.descricao).toContain('16')
    expect(r.linhas.find((l) => l.chave === 'conector_rj45')?.quantidade).toBe(16)
    expect(r.avisos).toEqual([])
  })
  it('avisa trecho IP acima do limite', () => {
    const r = calcularCftv({ tipoCamera: 'ip', parametros: PADROES_CFTV, custos: CUSTOS_EXEMPLO, cameras: [{ distanciaM: 120, nome: 'Fundos' }] })
    expect(r.avisos[0]).toContain('Fundos')
  })
  it('analógica: fonte, BNC e P4', () => {
    const r = calcularCftv({ tipoCamera: 'analogica', parametros: PADROES_CFTV, custos: CUSTOS_EXEMPLO, cameras: Array.from({ length: 4 }, () => ({ distanciaM: 20 })) })
    expect(r.linhas.find((l) => l.chave === 'conector_bnc')?.quantidade).toBe(8)
    expect(r.linhas.find((l) => l.chave === 'conector_p4')?.quantidade).toBe(4)
    expect(r.linhas.find((l) => l.chave === 'fonte')?.descricao).toContain('5 A')
  })
  it('sem custo informado, a linha fica sem preço e avisa', () => {
    const r = calcularCftv({ tipoCamera: 'ip', parametros: PADROES_CFTV, custos: {}, cameras: [{ distanciaM: 10 }] })
    expect(r.resumo.linhasSemPreco).toBeGreaterThan(0)
    expect(r.avisos.at(-1)).toContain('sem preço')
  })
  it('alarme: central pelo número de sensores e mão de obra', () => {
    const r = calcularCftv({
      tipoCamera: 'ip', cameras: [],
      alarme: { sensoresPresenca: 3, sensoresAbertura: 2, sensoresOutros: 0, sirene: true, teclado: false, semFio: true, fioPorSensorM: 15 },
      parametros: { ...PADROES_CFTV, maoDeObra: { porCamera: 0, porSensor: 50, porMetroCabo: 0, deslocamento: 80 } },
      custos: CUSTOS_EXEMPLO,
    })
    expect(r.linhas.find((l) => l.chave === 'central_alarme')?.descricao).toContain('8')
    expect(r.resumo.totalMaoDeObra).toBe(330)
  })
})
