// Fonte única dos textos de versões, preços e tabela comparativa da landing.
// Preços espelham app/assinar/page.tsx e app/api/asaas/checkout/route.ts (mensal, sem plano anual).

export type PlanoId = 'intro' | 'pro' | 'premium'

export interface Versao {
  id: PlanoId
  nome: string
  preco: string
  para: string
  resumo: string
  itens: string[]
  aviso?: string
}

export const VERSOES_LANDING: Versao[] = [
  {
    id: 'intro',
    nome: 'INTRO',
    preco: 'R$ 57,90',
    para: 'Para organizar o dia a dia e orçar',
    resumo: 'O ponto de partida de quem quer sair do caderno e da planilha.',
    itens: [
      'Orçamento em PDF, por link e WhatsApp, com aceite do cliente',
      'Contas a pagar e a receber, clientes e fornecedores',
      'Relatórios e DRE básico (gerencial, por caixa)',
      'Cálculo por ofício: você digita as medidas',
      'Estoque, entrada de mercadoria com margem e validade, consignação',
      'PDV e Caixa para controle interno',
    ],
    aviso: 'PDV não fiscal: não emite cupom nem nota fiscal.',
  },
  {
    id: 'pro',
    nome: 'PRO',
    preco: 'R$ 97,00',
    para: 'Para controlar o dinheiro de verdade',
    resumo: 'Gestão financeira completa, mais PDV e Caixa de controle.',
    itens: [
      'Dashboard, fluxo de caixa, cartões e contas correntes',
      'DRE intermediário (Competência e Caixa)',
      'Orçamentos completos: modelos por ofício, cálculo e lista de compras',
      'Cálculo a partir do projeto em PDF, com IA',
      'Catálogo de produtos e serviços, transportadoras e categorias',
      'PDV e Caixa para controle interno (os mesmos do INTRO)',
    ],
    aviso: 'PDV não fiscal: não emite cupom nem nota fiscal.',
  },
  {
    id: 'premium',
    nome: 'PREMIUM',
    preco: 'R$ 147,00',
    para: 'Para vender e emitir nota fiscal',
    resumo: 'Tudo do PRO, mais PDV fiscal e notas fiscais.',
    itens: [
      'Tudo do PRO',
      'NF-e (produtos) e NFC-e (cupom fiscal no PDV)',
      'NFS-e (serviços), em validação',
      'DRE completo, com CMV real',
      'Contabilidade: arquivos do mês para o seu contador',
    ],
    aviso: 'Notas fiscais só para MEI e Simples Nacional.',
  },
]

// Célula da tabela: true = tem, false = não tem, texto = situação especial.
export type Celula = boolean | string

export interface LinhaTabela {
  nome: string
  intro: Celula
  pro: Celula
  premium: Celula
}

export interface GrupoTabela {
  titulo: string
  linhas: LinhaTabela[]
}

export const TABELA_VERSOES: GrupoTabela[] = [
  {
    titulo: 'Orçamentos e serviço',
    linhas: [
      { nome: 'Orçamento em PDF com a sua logo, por link e WhatsApp', intro: true, pro: true, premium: true },
      { nome: 'Aceite do cliente com assinatura no celular', intro: true, pro: true, premium: true },
      { nome: 'Modelos por ofício', intro: true, pro: true, premium: true },
      { nome: 'Cálculo por ofício, com as suas medidas', intro: true, pro: true, premium: true },
      { nome: 'Cálculo a partir do projeto em PDF, com IA (2 leituras por mês)', intro: false, pro: true, premium: true },
      { nome: 'Pix com QR Code; sinal e parcelas viram conta a receber', intro: true, pro: true, premium: true },
      { nome: 'Lucro e margem com aviso de prejuízo', intro: true, pro: true, premium: true },
      { nome: 'Lista de compras do orçamento', intro: true, pro: true, premium: true },
      { nome: 'Ordem de serviço, agenda de serviços e recibo', intro: true, pro: true, premium: true },
    ],
  },
  {
    titulo: 'Financeiro',
    linhas: [
      { nome: 'Contas a pagar e a receber, clientes e fornecedores', intro: true, pro: true, premium: true },
      { nome: 'DRE básico (gerencial, por caixa)', intro: true, pro: true, premium: true },
      { nome: 'DRE intermediário: Competência e Caixa', intro: false, pro: true, premium: true },
      { nome: 'DRE completo, com CMV real', intro: false, pro: false, premium: true },
      { nome: 'Dashboard interativo com gráficos', intro: true, pro: true, premium: true },
      { nome: 'Relatórios com exportação', intro: true, pro: true, premium: true },
      { nome: 'Fluxo de caixa', intro: false, pro: true, premium: true },
      { nome: 'Categorias e centros de custo', intro: false, pro: true, premium: true },
      { nome: 'Cartões de crédito e contas correntes', intro: false, pro: true, premium: true },
    ],
  },
  {
    titulo: 'Estoque e loja',
    linhas: [
      { nome: 'Cadastro de produtos e estoque', intro: true, pro: true, premium: true },
      { nome: 'Entrada de mercadoria com custo, margem, lote e validade', intro: true, pro: false, premium: false },
      { nome: 'Consignação: acerto com fornecedor e recibo', intro: true, pro: false, premium: false },
      { nome: 'Importar XML de NF-e no estoque', intro: false, pro: true, premium: true },
      { nome: 'Transportadoras', intro: false, pro: true, premium: true },
    ],
  },
  {
    titulo: 'PDV e Caixa',
    linhas: [
      { nome: 'PDV com leitor de código de barras, fiado e pagamento misto', intro: 'Não fiscal', pro: 'Não fiscal', premium: 'Fiscal' },
      { nome: 'Caixa: abrir, movimentar e fechar', intro: true, pro: true, premium: true },
      { nome: 'Cupom fiscal (NFC-e) na venda do PDV', intro: false, pro: false, premium: 'Em validação' },
    ],
  },
  {
    titulo: 'Notas fiscais (MEI e Simples Nacional)',
    linhas: [
      { nome: 'NF-e (nota de produtos)', intro: false, pro: false, premium: true },
      { nome: 'NFS-e (nota de serviços)', intro: false, pro: false, premium: 'Em validação' },
      { nome: 'Cadastro fiscal por produto e certificado digital A1', intro: false, pro: false, premium: true },
      { nome: 'Arquivos do mês para o contador (planilhas e XMLs)', intro: false, pro: false, premium: true },
    ],
  },
  {
    titulo: 'Geral',
    linhas: [
      { nome: '14 dias grátis, sem cartão', intro: true, pro: true, premium: true },
      { nome: 'Ajuda e tutorial dentro do sistema', intro: true, pro: true, premium: true },
      { nome: 'Tema claro e escuro', intro: true, pro: true, premium: true },
    ],
  },
]

export const NOTA_TABELA =
  'PDV não fiscal no INTRO e no PRO: não emite cupom nem nota fiscal e não faz escrituração contábil. “Em validação”: já está no sistema, ainda em teste com clientes reais. As funções fiscais valem só para MEI e Simples Nacional.'
