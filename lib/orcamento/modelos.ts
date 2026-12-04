// Modelos de orçamento por ofício: listas de serviços e materiais comuns para o autônomo tocar e adicionar.
// IMPORTANTE: não trazem preço (cada profissional informa o seu). São sugestões para editar, não tabela de referência.

export type TipoLinhaModelo = 'servico' | 'material'

export interface LinhaModelo {
  nome: string
  tipo: TipoLinhaModelo
  unidade: string // só informativo, vai no nome ("(m²)")
}

export interface ModeloOficio {
  id: string
  nome: string
  linhas: LinhaModelo[]
}

const s = (nome: string, unidade = 'un'): LinhaModelo => ({ nome, tipo: 'servico', unidade })
const m = (nome: string, unidade = 'un'): LinhaModelo => ({ nome, tipo: 'material', unidade })

export const MODELOS_OFICIO: ModeloOficio[] = [
  { id: 'eletricista', nome: 'Eletricista', linhas: [
    s('Ponto de tomada'), s('Ponto de iluminação'), s('Ponto de interruptor'), s('Instalação de chuveiro'),
    s('Instalação/troca de quadro de distribuição'), s('Instalação de ventilador de teto'), s('Passagem de eletroduto (m)', 'm'),
    m('Cabo flexível (m)', 'm'), m('Disjuntor'), m('Tomada 10A/20A'), m('Interruptor'), m('Eletroduto (m)', 'm'),
  ] },
  { id: 'cftv', nome: 'Instalador CFTV / alarme', linhas: [
    s('Instalação de câmera'), s('Instalação e configuração do gravador (DVR/NVR)'), s('Passagem de cabo (m)', 'm'),
    s('Configuração de acesso remoto no celular'), s('Instalação de central de alarme'), s('Instalação de sensor'),
    m('Câmera'), m('Gravador (DVR/NVR)'), m('HD'), m('Fonte'), m('Cabo (m)', 'm'), m('Conectores e suportes'), m('Sensor'), m('Sirene'),
  ] },
  { id: 'arcondicionado', nome: 'Ar-condicionado', linhas: [
    s('Instalação de ar-condicionado split'), s('Instalação de infraestrutura (tubulação e dreno)'), s('Limpeza/manutenção preventiva'),
    s('Carga de gás'), s('Instalação de ponto elétrico dedicado'), m('Tubulação de cobre (m)', 'm'), m('Suporte para condensadora'),
    m('Cabo PP (m)', 'm'), m('Dreno (m)', 'm'), m('Disjuntor dedicado'),
  ] },
  { id: 'gesseiro', nome: 'Gesseiro', linhas: [
    s('Forro de gesso liso (m²)', 'm²'), s('Forro de gesso com sanca (m)', 'm'), s('Parede de drywall (m²)', 'm²'),
    s('Revestimento de gesso (m²)', 'm²'), s('Moldura/cortineiro (m)', 'm'), m('Placa de gesso'), m('Perfis e tabicas'), m('Massa e fita'),
  ] },
  { id: 'serralheiro', nome: 'Serralheiro', linhas: [
    s('Portão (m²)', 'm²'), s('Grade/guarda-corpo (m)', 'm'), s('Estrutura metálica'), s('Reparo e solda'),
    s('Instalação de automatizador de portão'), m('Metalon/tubo'), m('Chapa'), m('Tinta e fundo anticorrosivo'), m('Motor do portão'),
  ] },
  { id: 'pintor', nome: 'Pintor', linhas: [
    s('Pintura de parede interna (m²)', 'm²'), s('Pintura de fachada (m²)', 'm²'), s('Pintura de teto (m²)', 'm²'),
    s('Preparação: lixa e massa corrida (m²)', 'm²'), s('Pintura de portas e janelas'), m('Tinta (lata)'), m('Selador/fundo'), m('Massa corrida'), m('Rolo, pincel e fita'),
  ] },
  { id: 'pedreiro', nome: 'Pedreiro', linhas: [
    s('Levantamento de parede (m²)', 'm²'), s('Reboco (m²)', 'm²'), s('Assentamento de piso (m²)', 'm²'),
    s('Contrapiso (m²)', 'm²'), s('Reforma de banheiro'), m('Cimento (saco)'), m('Areia'), m('Tijolo/bloco'), m('Argamassa'), m('Piso/revestimento (m²)', 'm²'),
  ] },
  { id: 'vidraceiro', nome: 'Vidraceiro', linhas: [
    s('Instalação de box de banheiro'), s('Instalação de espelho'), s('Janela de vidro'), s('Porta de vidro temperado'),
    s('Troca de vidro'), m('Vidro temperado (m²)', 'm²'), m('Ferragens'), m('Silicone'),
  ] },
  { id: 'encanador', nome: 'Encanador', linhas: [
    s('Troca de torneira/registro'), s('Reparo de vazamento'), s('Instalação de vaso sanitário'), s('Desentupimento'),
    s('Instalação de caixa d\'água'), m('Tubo e conexões'), m('Registro'), m('Torneira'), m('Veda rosca e cola'),
  ] },
]

export function textoLinha(l: LinhaModelo): string {
  return l.nome
}
