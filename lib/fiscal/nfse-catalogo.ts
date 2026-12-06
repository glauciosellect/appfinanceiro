// Catálogo de serviços da NFS-e (padrão nacional). Só PREMIUM (a tela fica atrás do PremiumGuard).
//
// codigoNacional = cTribNac, 6 dígitos (item+subitem+desdobramento), conferido 1:1 contra a lista
// oficial do Sistema Nacional NFS-e (gov.br/nfse). complementoMunicipal = cTribMun, 3 dígitos, que
// cada município define: SÓ entra aqui quando foi visto em nota real/Emissor Nacional, e vale só
// para o município em complementoIBGE. Nada "a confirmar" é cadastrado: nesses casos o usuário
// recebe o aviso para confirmar com a prefeitura (ver avisoDoServico).
//
// situacao:
//  - 'confirmado': código nacional + complemento vistos no Emissor Nacional / em nota real (Juiz de Fora, 06/12/2026)
//  - 'nacional':   código nacional oficial; complemento do município NÃO confirmado
//  - 'revisar':    a descrição junta serviços de códigos nacionais diferentes; não emitir (fica fora da lista)
export type SituacaoServico = 'confirmado' | 'nacional' | 'revisar'

export interface ServicoNfse {
  /** identificador único na lista (quando o mesmo código tem variantes por complemento); padrão = codigo */
  id?: string
  codigo: string
  descricao: string
  aliquota: number
  codigoNacional: string
  complementoMunicipal?: string
  complementoIBGE?: string
  /** vazio = o usuário informa/confere (não inventamos CNAE nem NBS) */
  cnae: string
  indop: string
  cClassTrib: string
  nbs: string
  situacao: SituacaoServico
}

export const idServico = (s: ServicoNfse) => s.id ?? s.codigo

export const CATALOGO_NFSE: ServicoNfse[] = [
  { codigo: '1.01', descricao: 'Análise e desenvolvimento de sistemas', aliquota: 2, codigoNacional: '010101', cnae: '6201501', indop: '100301', cClassTrib: '000001', nbs: '115021000', situacao: 'nacional' },
  { codigo: '1.02', descricao: 'Programação', aliquota: 2, codigoNacional: '010201', cnae: '6201501', indop: '100301', cClassTrib: '000001', nbs: '115021000', situacao: 'nacional' },
  { codigo: '1.03', descricao: 'Processamento de dados e congêneres', aliquota: 2, codigoNacional: '010301', cnae: '6311900', indop: '100301', cClassTrib: '000001', nbs: '115061000', situacao: 'nacional' },
  { codigo: '1.04', descricao: 'Elaboração de programas de computadores', aliquota: 2, codigoNacional: '010401', cnae: '6201501', indop: '100301', cClassTrib: '000001', nbs: '115021000', situacao: 'nacional' },
  { codigo: '1.05', descricao: 'Licenciamento ou cessão de direito de uso de programas', aliquota: 2, codigoNacional: '010501', cnae: '5820901', indop: '100501', cClassTrib: '000001', nbs: '110332100', situacao: 'nacional' },
  { codigo: '1.07', descricao: 'Suporte técnico em informática', aliquota: 2, codigoNacional: '010701', complementoMunicipal: '008', complementoIBGE: '3136702', cnae: '6209100', indop: '050101', cClassTrib: '000001', nbs: '115013000', situacao: 'confirmado' },
  { codigo: '6.02', descricao: 'Medicina e biomedicina', aliquota: 3, codigoNacional: '060200100', cnae: '8630501', indop: '030101', cClassTrib: '000001', nbs: '126022000', situacao: 'revisar' },
  { codigo: '6.09', descricao: 'Psicologia, psicanálise, terapia ocupacional', aliquota: 3, codigoNacional: '060900100', cnae: '8650006', indop: '030101', cClassTrib: '000001', nbs: '126023000', situacao: 'revisar' },
  { codigo: '7.01', descricao: 'Engenharia, agronomia, agrimensura, arquitetura', aliquota: 3, codigoNacional: '070100100', cnae: '7112000', indop: '100301', cClassTrib: '200052', nbs: '114021100', situacao: 'revisar' },
  { codigo: '10.01', descricao: 'Agenciamento, corretagem de seguros', aliquota: 5, codigoNacional: '100102', cnae: '6622300', indop: '100301', cClassTrib: '000001', nbs: '109061100', situacao: 'nacional' },
  { id: '14.01-inf', codigo: '14.01', descricao: 'Manutenção de computadores e equipamentos de informática ou telecomunicação', aliquota: 2, codigoNacional: '140101', complementoMunicipal: '009', complementoIBGE: '3136702', cnae: '9521500', indop: '050101', cClassTrib: '000001', nbs: '120011000', situacao: 'confirmado' },
  { id: '14.01-clim', codigo: '14.01', descricao: 'Manutenção de sistemas de climatização (ar-condicionado)', aliquota: 2, codigoNacional: '140101', complementoMunicipal: '008', complementoIBGE: '3136702', cnae: '9521500', indop: '050101', cClassTrib: '000001', nbs: '120011000', situacao: 'confirmado' },
  { id: '14.01-ele', codigo: '14.01', descricao: 'Manutenção de aparelhos e redes elétricas', aliquota: 2, codigoNacional: '140101', complementoMunicipal: '005', complementoIBGE: '3136702', cnae: '9521500', indop: '050101', cClassTrib: '000001', nbs: '120011000', situacao: 'confirmado' },
  { id: '14.01-hid', codigo: '14.01', descricao: 'Manutenção de redes hidráulicas e de combustíveis', aliquota: 2, codigoNacional: '140101', complementoMunicipal: '007', complementoIBGE: '3136702', cnae: '9521500', indop: '050101', cClassTrib: '000001', nbs: '120011000', situacao: 'confirmado' },
  { id: '14.01-ext', codigo: '14.01', descricao: 'Carga e recarga de extintores, cilindros e cartuchos de impressão', aliquota: 2, codigoNacional: '140101', complementoMunicipal: '004', complementoIBGE: '3136702', cnae: '9521500', indop: '050101', cClassTrib: '000001', nbs: '120011000', situacao: 'confirmado' },
  { codigo: '14.02', descricao: 'Assistência técnica', aliquota: 2, codigoNacional: '140201', complementoMunicipal: '002', complementoIBGE: '3136702', cnae: '6209100', indop: '050101', cClassTrib: '000001', nbs: '115013000', situacao: 'confirmado' },
  { codigo: '14.06', descricao: 'Instalação e montagem de aparelhos, máquinas e equipamentos', aliquota: 2, codigoNacional: '140601', complementoMunicipal: '006', complementoIBGE: '3136702', cnae: '4321500', indop: '050101', cClassTrib: '000001', nbs: '101061200', situacao: 'confirmado' },
  { codigo: '17.01', descricao: 'Assessoria ou consultoria de qualquer natureza', aliquota: 2, codigoNacional: '170101', cnae: '7020400', indop: '100301', cClassTrib: '000001', nbs: '106084000', situacao: 'nacional' },
  { codigo: '17.06', descricao: 'Propaganda e publicidade', aliquota: 2, codigoNacional: '170601', cnae: '7311400', indop: '100301', cClassTrib: '000001', nbs: '114061100', situacao: 'nacional' },
  { codigo: '17.19', descricao: 'Contabilidade, auditoria, guarda-livros', aliquota: 2, codigoNacional: '171901', cnae: '6920601', indop: '100301', cClassTrib: '200052', nbs: '113022100', situacao: 'nacional' },
  { codigo: '13.03', descricao: 'Estúdios fotográficos e cinematográficos', aliquota: 2, codigoNacional: '130301', cnae: '7420001', indop: '100301', cClassTrib: '000001', nbs: '114053000', situacao: 'nacional' },
  // Ofícios: complemento lido no Emissor Nacional (Juiz de Fora, 06/12/2026). CNAE e NBS ficam em branco
  // de propósito: o usuário confere com o contador/prefeitura (a NBS só é exigida pela Contora com IBS/CBS).
  { id: '7.02-038', codigo: '7.02', descricao: 'Instalação elétrica, iluminação e para-raios em imóvel (obra)', aliquota: 3, codigoNacional: '070201', complementoMunicipal: '038', complementoIBGE: '3136702', cnae: '', indop: '', cClassTrib: '', nbs: '', situacao: 'confirmado' },
  { id: '7.02-041', codigo: '7.02', descricao: 'Instalação de alarme, CFTV e proteção contra incêndio em imóvel (obra)', aliquota: 3, codigoNacional: '070201', complementoMunicipal: '041', complementoIBGE: '3136702', cnae: '', indop: '', cClassTrib: '', nbs: '', situacao: 'confirmado' },
  { id: '7.02-044', codigo: '7.02', descricao: 'Instalação de refrigeração central / ar-condicionado em imóvel (obra)', aliquota: 3, codigoNacional: '070201', complementoMunicipal: '044', complementoIBGE: '3136702', cnae: '', indop: '', cClassTrib: '', nbs: '', situacao: 'confirmado' },
  { id: '7.02-045', codigo: '7.02', descricao: 'Alvenaria, chapisco, emboço e reboco (obra)', aliquota: 3, codigoNacional: '070201', complementoMunicipal: '045', complementoIBGE: '3136702', cnae: '', indop: '', cClassTrib: '', nbs: '', situacao: 'confirmado' },
  { id: '7.02-047', codigo: '7.02', descricao: 'Instalação de esquadrias de metal, madeira ou outro material (obra)', aliquota: 3, codigoNacional: '070201', complementoMunicipal: '047', complementoIBGE: '3136702', cnae: '', indop: '', cClassTrib: '', nbs: '', situacao: 'confirmado' },
  { id: '7.02-049', codigo: '7.02', descricao: 'Pintura em obra de construção civil', aliquota: 3, codigoNacional: '070201', complementoMunicipal: '049', complementoIBGE: '3136702', cnae: '', indop: '', cClassTrib: '', nbs: '', situacao: 'confirmado' },
  { id: '7.02-051', codigo: '7.02', descricao: 'Acabamento em gesso, estuque e outros materiais (obra)', aliquota: 3, codigoNacional: '070201', complementoMunicipal: '051', complementoIBGE: '3136702', cnae: '', indop: '', cClassTrib: '', nbs: '', situacao: 'confirmado' },
  { id: '7.05-003', codigo: '7.05', descricao: 'Reparação, conservação e reforma de imóveis em geral', aliquota: 3, codigoNacional: '070501', complementoMunicipal: '003', complementoIBGE: '3136702', cnae: '', indop: '', cClassTrib: '', nbs: '', situacao: 'confirmado' },
  { id: '7.06-004', codigo: '7.06', descricao: 'Instalação de placas de gesso, com material fornecido pelo cliente', aliquota: 5, codigoNacional: '070602', complementoMunicipal: '004', complementoIBGE: '3136702', cnae: '', indop: '', cClassTrib: '', nbs: '', situacao: 'confirmado' },
  { id: '11.02-002', codigo: '11.02', descricao: 'Vigilância, segurança ou monitoramento de bens e pessoas (alarme/CFTV)', aliquota: 5, codigoNacional: '110201', complementoMunicipal: '002', complementoIBGE: '3136702', cnae: '', indop: '', cClassTrib: '', nbs: '', situacao: 'confirmado' },
  { id: '14.13-002', codigo: '14.13', descricao: 'Serralheria', aliquota: 5, codigoNacional: '141302', complementoMunicipal: '002', complementoIBGE: '3136702', cnae: '', indop: '', cClassTrib: '', nbs: '', situacao: 'confirmado' },
]

/** Serviços que podem ser oferecidos para emissão. */
export const SERVICOS_EMISSAO = CATALOGO_NFSE.filter((s) => s.situacao !== 'revisar')

const AVISO_SEM_CNAE = 'Cadastre os CNAEs da sua empresa em Configurações > Fiscal. O CNAE é lido de lá, não precisa digitar na emissão.'

export interface ResolucaoServico {
  /** complemento municipal (3 dígitos) a enviar, ou '' se não há um confirmado para este município */
  complemento: string
  /** mensagem para o usuário, ou null se está tudo confirmado */
  aviso: string | null
}

/** Decide o complemento e o aviso para um serviço, conforme o município da empresa (código IBGE). */
export function resolverServico(servico: ServicoNfse, municipioIBGE?: string | null, empresaTemCnae = true): ResolucaoServico {
  const doMunicipio = !!servico.complementoMunicipal && (!servico.complementoIBGE || servico.complementoIBGE === municipioIBGE)
  const avisoCnae = empresaTemCnae ? '' : AVISO_SEM_CNAE + ' '
  if (servico.situacao === 'confirmado' && doMunicipio) {
    return { complemento: servico.complementoMunicipal!, aviso: avisoCnae ? avisoCnae.trim() : null }
  }
  return {
    complemento: '',
    aviso:
      avisoCnae +
      'Confirme com a sua prefeitura se este serviço exige o código municipal complementar (3 dígitos). ' +
      'Se a nota voltar com erro E0312 ou E0314, informe o código que a prefeitura indicar no campo abaixo e emita de novo.',
  }
}

/** O complemento digitado à mão precisa ter exatamente 3 dígitos (ou ficar vazio). */
export function complementoValido(v: string): boolean {
  return v === '' || /^\d{3}$/.test(v)
}
