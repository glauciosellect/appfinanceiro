// Validações de regime antes de enviar a NF-e à Contora, para evitar rejeições previsíveis da SEFAZ.
// O Money atende só Simples Nacional e MEI. Regras vêm da documentação da Contora:
// - rejeição 180: o regime (CRT) enviado não bate com o cadastro da empresa na SEFAZ;
// - rejeição 782: MEI só pode usar CSOSN 102, 300 ou 400;
// - MEI (CRT 4) não deve enviar o grupo IBS/CBS.

export const CSOSN_MEI = ['102', '300', '400'] as const

const ROTULO: Record<string, string> = {
  simples: 'Simples Nacional',
  mei: 'MEI',
  presumido: 'Lucro Presumido',
  real: 'Lucro Real',
}

const DE_PERFIL: Record<string, string> = {
  simples: 'simples',
  mei: 'mei',
  lucro_presumido: 'presumido',
  lucro_real: 'real',
}

export function regimePerfilParaContora(regimePerfil: unknown): string | null {
  return DE_PERFIL[String(regimePerfil ?? '')] ?? null
}

export interface EntradaValidacao {
  regimePerfil: unknown
  /** regime gravado em fiscal_config na última vez que a empresa foi enviada à Contora */
  regimeContora: unknown
  csosnItens: Array<string | null | undefined>
}

/** Devolve a mensagem de erro em português, ou null se estiver tudo certo. */
export function validarEmissaoNfe({ regimePerfil, regimeContora, csosnItens }: EntradaValidacao): string | null {
  const esperado = regimePerfilParaContora(regimePerfil)
  if (!esperado) {
    return 'Defina o regime tributário (Simples Nacional ou MEI) no Perfil da Empresa antes de emitir.'
  }
  const enviado = String(regimeContora ?? '')
  if (enviado && enviado !== esperado) {
    return `O regime do Perfil da Empresa (${ROTULO[esperado]}) é diferente do regime cadastrado na Contora (${ROTULO[enviado] ?? enviado}). ` +
      'A SEFAZ rejeitaria a nota (rejeição 180). Vá em Configurações > Fiscal e toque em "Ativar" novamente para atualizar o cadastro.'
  }
  if (esperado === 'mei') {
    const invalidos = Array.from(new Set(
      csosnItens.map((c) => (c ?? '400')).filter((c) => !(CSOSN_MEI as readonly string[]).includes(c)),
    ))
    if (invalidos.length) {
      return `MEI só pode usar CSOSN 102, 300 ou 400 (a SEFAZ rejeita os demais, rejeição 782). Corrija o cadastro fiscal do produto: CSOSN ${invalidos.join(', ')}.`
    }
  }
  return null
}

/** MEI não envia o grupo IBS/CBS. Simples pode enviar (opcional). */
export function podeEnviarIbsCbs(regimePerfil: unknown): boolean {
  return regimePerfilParaContora(regimePerfil) === 'simples'
}
