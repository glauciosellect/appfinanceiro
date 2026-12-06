// Tributação de cada item da NF-e conforme o regime do emitente e o cadastro fiscal do produto.
// Simples/MEI (CRT 1) usam CSOSN; a Contora recomenda 102 para venda comum
// (https://fiscal.contora.com.br/documentacao/nfe). Produto sem cadastro fiscal mantém o
// comportamento anterior (origem 0 e CSOSN 400), para não mudar nota de quem ainda não preencheu.
export const CSOSN_SIMPLES = ['101', '102', '103', '201', '202', '203', '300', '400', '500', '900'] as const

export const CSOSN_ROTULOS: Record<string, string> = {
  '102': '102 - Tributada sem permissão de crédito (venda comum)',
  '101': '101 - Tributada com permissão de crédito',
  '103': '103 - Isenta no Simples',
  '300': '300 - Imune',
  '400': '400 - Não tributada pelo Simples',
  '500': '500 - ICMS cobrado antes por substituição tributária',
}

export interface TributacaoItem {
  icms_origem: string
  icms_situacao_tributaria: string
  icms_aliquota?: number
  pis_situacao_tributaria: string
  pis_aliquota_porcentual?: number
  cofins_situacao_tributaria: string
  cofins_aliquota_porcentual?: number
}

export function origemValida(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 8
}

export function csosnValido(v: unknown): v is string {
  return typeof v === 'string' && (CSOSN_SIMPLES as readonly string[]).includes(v)
}

/** regime: '1' = Simples/MEI, qualquer outro = regime normal (fora do foco do Money, mantido como estava). */
export function tributacaoItem(regime: string, produto?: { icms_origem?: number | null; icms_csosn?: string | null }): TributacaoItem {
  const origem = origemValida(produto?.icms_origem) ? String(produto!.icms_origem) : '0'
  if (regime === '1') {
    return {
      icms_origem: origem,
      icms_situacao_tributaria: csosnValido(produto?.icms_csosn) ? produto!.icms_csosn! : '400',
      pis_situacao_tributaria: '07',
      cofins_situacao_tributaria: '07',
    }
  }
  return {
    icms_origem: origem,
    icms_situacao_tributaria: '00',
    icms_aliquota: 12,
    pis_situacao_tributaria: '01',
    pis_aliquota_porcentual: 1.65,
    cofins_situacao_tributaria: '01',
    cofins_aliquota_porcentual: 7.6,
  }
}
