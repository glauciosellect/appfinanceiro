/**
 * Roteiros "Como fazer" da Central de Ajuda e da busca Ctrl + K.
 * Escritos só com o que o SyncroMoney realmente faz hoje. Para mudar um texto, edite aqui.
 */
import type { VersaoAjuda } from './menu'

export interface Roteiro {
  id: string
  titulo: string
  resumo: string
  passos: string[]
  /** Tela que o roteiro abre. */
  href: string
  /** Sinônimos para a busca achar o roteiro. */
  palavras: string[]
  versao: VersaoAjuda
  /** Só no plano PREMIUM. */
  premium?: boolean
}

export const COMO_FAZER: Roteiro[] = [
  // ───────────── PRO e PREMIUM ─────────────
  {
    id: 'p-conta-corrente', versao: 'padrao', href: '/contas-correntes',
    titulo: 'Como cadastrar uma conta bancária',
    resumo: 'Sem uma conta cadastrada, não dá para registrar recebimentos e pagamentos.',
    palavras: ['banco', 'conta corrente', 'saldo', 'caixa', 'pix', 'poupança'],
    passos: [
      'Abra Contas Correntes no menu.',
      'Clique em “Nova Conta”.',
      'Dê um apelido (ex.: Conta Principal), escolha o tipo e informe o saldo inicial.',
      'Se quiser, informe agência e chave PIX.',
      'Salve. Repita para cada conta que você tem.',
    ],
  },
  {
    id: 'p-cliente', versao: 'padrao', href: '/clientes',
    titulo: 'Como cadastrar um cliente',
    resumo: 'O cliente é usado em Contas a Receber, Orçamentos e notas.',
    palavras: ['cliente', 'cpf', 'cnpj', 'comprador', 'cadastro'],
    passos: [
      'Abra Clientes no menu e clique em “Novo Cliente”.',
      'Escolha Pessoa Física ou Pessoa Jurídica.',
      'Informe o nome. Se for empresa, digite o CNPJ: os dados são preenchidos sozinhos.',
      'Complete telefone e e-mail, se tiver, e salve.',
    ],
  },
  {
    id: 'p-fornecedor', versao: 'padrao', href: '/fornecedores',
    titulo: 'Como cadastrar um fornecedor',
    resumo: 'Ajuda a organizar e filtrar as suas despesas.',
    palavras: ['fornecedor', 'compras', 'despesa'],
    passos: [
      'Abra Fornecedores no menu e clique em “Novo Fornecedor”.',
      'Informe o nome e escolha a categoria.',
      'Preencha os contatos, se quiser, e salve.',
    ],
  },
  {
    id: 'p-cartao', versao: 'padrao', href: '/cartoes',
    titulo: 'Como cadastrar um cartão de crédito',
    resumo: 'Para pagar despesas no cartão e acompanhar limite e faturas.',
    palavras: ['cartao', 'fatura', 'limite', 'credito'],
    passos: [
      'Abra Cartões no menu e clique em “Novo Cartão”.',
      'Escolha a bandeira e informe o titular, os 4 últimos dígitos e o limite.',
      'Informe o dia do vencimento e o melhor dia de compra.',
      'Se quiser, escolha a conta corrente que paga a fatura e salve.',
    ],
  },
  {
    id: 'p-produto-servico', versao: 'padrao', href: '/produtos',
    titulo: 'Como cadastrar produtos e serviços',
    resumo: 'O catálogo é usado em Orçamentos e, no PREMIUM, também em PDV e notas.',
    palavras: ['produto', 'servico', 'catalogo', 'preco', 'codigo de barras', 'plu'],
    passos: [
      'Para produtos, abra Produtos no menu (seção VENDAS) e cadastre nome, preço e, se tiver, código de barras ou PLU.',
      'Para serviços, abra Serviços e informe nome, unidade, preço de custo e preço de venda.',
      'Salve. Os itens já aparecem nos Orçamentos.',
    ],
  },
  {
    id: 'p-receber', versao: 'padrao', href: '/contas-receber',
    titulo: 'Como criar uma conta a receber',
    resumo: 'Registre uma cobrança, à vista ou parcelada.',
    palavras: ['cobranca', 'receber', 'parcela', 'venda', 'cobrar cliente', 'receita'],
    passos: [
      'Abra Contas a Receber e clique em “Nova Conta a Receber”.',
      'Escolha o cliente (cadastre antes, se ainda não existir).',
      'Escreva a descrição, o valor total e o número de parcelas. Para parcela única, deixe 1.',
      'Informe a data da 1ª parcela e a conta de destino. Se precisar, informe entrada e juros.',
      'Clique em “Criar Conta”. As parcelas são geradas sozinhas.',
    ],
  },
  {
    id: 'p-registrar-recebimento', versao: 'padrao', href: '/contas-receber',
    titulo: 'Como dar baixa em um recebimento',
    resumo: 'Marque a parcela como recebida quando o dinheiro entrar.',
    palavras: ['baixa', 'recebi', 'recebimento', 'receber parcela', 'pago'],
    passos: [
      'Abra Contas a Receber e fique na aba Parcelas.',
      'Na parcela, clique em “Receber”.',
      'Confira o valor recebido e a data. Se houver, informe juros ou desconto.',
      'Escolha a conta de destino e clique em “Registrar Recebimento”.',
    ],
  },
  {
    id: 'p-pagar', versao: 'padrao', href: '/contas-pagar',
    titulo: 'Como lançar uma conta a pagar',
    resumo: 'Registre aluguel, fornecedores e outras despesas.',
    palavras: ['despesa', 'pagar', 'boleto', 'aluguel', 'conta fixa', 'parcela'],
    passos: [
      'Abra Contas a Pagar e clique em “Nova Conta a Pagar”.',
      'Se quiser, escolha o fornecedor.',
      'Escreva a descrição, o valor total e o número de parcelas. Em despesa fixa, coloque quantos meses quer lançar.',
      'Informe a data da 1ª parcela e escolha a conta corrente (ou o cartão) que paga.',
      'Clique em “Criar Conta”.',
    ],
  },
  {
    id: 'p-registrar-pagamento', versao: 'padrao', href: '/contas-pagar',
    titulo: 'Como registrar um pagamento',
    resumo: 'Dê baixa na despesa quando você pagar.',
    palavras: ['pagamento', 'baixa', 'paguei', 'pagar parcela'],
    passos: [
      'Abra Contas a Pagar na aba Parcelas.',
      'Na parcela, clique em “Pagar”.',
      'No quadro “Registrar Pagamento”, confira o valor e a data, informe juros ou multa se houver e escolha “Pagar via” Conta ou Cartão.',
      'Clique em “Confirmar Pagamento”.',
    ],
  },
  {
    id: 'p-orcamento', versao: 'padrao', href: '/orcamentos',
    titulo: 'Como fazer e enviar um orçamento',
    resumo: 'Monte a proposta, gere o PDF e envie o link ao cliente.',
    palavras: ['orcamento', 'proposta', 'pdf', 'whatsapp', 'enviar', 'aceite'],
    passos: [
      'Abra Orçamentos e clique em “Novo Orçamento”. Escolha o cliente.',
      'Adicione produtos e serviços. Dá para dar desconto por item.',
      'Preencha título, condições de pagamento e garantia, e salve.',
      'Clique em “Gerar Orçamento” para abrir o PDF.',
      'Envie com “Compartilhar” (WhatsApp ou e-mail), “Baixar PDF” ou “Copiar link”.',
      'Quando o cliente aceitar pelo link, aparece o selo “Aceito” na lista.',
    ],
  },
  {
    id: 'p-estoque', versao: 'padrao', href: '/estoque',
    titulo: 'Como corrigir o estoque',
    resumo: 'Ajuste quebras, perdas e contagem física.',
    palavras: ['estoque', 'ajuste', 'quebra', 'perda', 'contagem'],
    passos: [
      'Abra Estoque no menu.',
      'Clique em “Ajustar Estoque”.',
      'Escolha o produto, o tipo de movimento (entrada ou saída) e a quantidade.',
      'Escreva o motivo (ex.: contagem física) e salve.',
    ],
  },
  {
    id: 'p-transferir', versao: 'padrao', href: '/contas-correntes',
    titulo: 'Como transferir dinheiro entre contas',
    resumo: 'Mova o saldo de uma conta para outra.',
    palavras: ['transferencia', 'transferir', 'mover dinheiro'],
    passos: [
      'Abra Contas Correntes e clique em transferir.',
      'Escolha a conta de origem e a de destino.',
      'Informe o valor e o motivo e clique em “Transferir”.',
    ],
  },
  {
    id: 'p-fluxo', versao: 'padrao', href: '/fluxo-caixa',
    titulo: 'Como ver o fluxo de caixa',
    resumo: 'Entradas, saídas e saldo projetado no período.',
    palavras: ['fluxo', 'caixa', 'saldo', 'projecao', 'extrato'],
    passos: [
      'Abra Fluxo de Caixa no menu.',
      'Escolha a visão: Mês, Trimestre, Ano ou Período.',
      'Se quiser ver só uma conta, escolha-a no filtro “Todas as contas”.',
      'Veja os totais no alto e o extrato detalhado embaixo.',
    ],
  },
  {
    id: 'p-relatorio', versao: 'padrao', href: '/relatorios',
    titulo: 'Como gerar um relatório',
    resumo: 'Recebimentos, pagamentos, inadimplência e fluxo de caixa.',
    palavras: ['relatorio', 'inadimplencia', 'csv', 'imprimir', 'devedores'],
    passos: [
      'Abra Relatórios no menu.',
      'Escolha o relatório: Recebimentos, Pagamentos, Inadimplência ou Fluxo de Caixa.',
      'Informe a data inicial e a final e clique em “Gerar Relatório”.',
      'Use “CSV” para baixar ou “Imprimir”.',
    ],
  },
  {
    id: 'p-perfil', versao: 'padrao', href: '/configuracoes',
    titulo: 'Como preencher o perfil da empresa',
    resumo: 'Os dados aparecem em orçamentos e relatórios.',
    palavras: ['perfil', 'empresa', 'logo', 'cnpj', 'regime', 'endereco'],
    passos: [
      'Abra Configurações e vá para a aba de perfil.',
      'Escolha Pessoa Física ou Jurídica e informe o CPF ou CNPJ.',
      'Confira razão social, endereço, contato e regime tributário.',
      'Se quiser, envie a logo e salve.',
    ],
  },
  {
    id: 'p-pdv', versao: 'padrao', premium: true, href: '/pdv',
    titulo: 'Como vender no PDV',
    resumo: 'Venda no balcão com baixa automática de estoque.',
    palavras: ['pdv', 'venda', 'balcao', 'caixa', 'codigo de barras'],
    passos: [
      'Abra o PDV. Na primeira venda do turno, o sistema pede para abrir o caixa: informe o operador e o troco inicial.',
      'Busque o produto por nome, código de barras ou PLU e adicione à venda.',
      'Escolha a forma de pagamento e finalize.',
      'No fim do turno, feche o caixa na tela Caixa.',
    ],
  },
  {
    id: 'p-nfse', versao: 'padrao', premium: true, href: '/nfse',
    titulo: 'Como emitir uma NFS-e (serviços)',
    resumo: 'Nota de serviços direto pelo sistema.',
    palavras: ['nota', 'nfse', 'servico', 'prefeitura', 'iss'],
    passos: [
      'Antes, ative a emissão fiscal em Configurações → Fiscal.',
      'Abra NFS-e e clique em “Emitir NFS-e”.',
      'Escolha o tomador, o serviço e a competência, e escreva a discriminação.',
      'Informe quantidade, valor e ISS e clique em “Transmitir à Prefeitura”.',
    ],
  },
  {
    id: 'p-nfe', versao: 'padrao', premium: true, href: '/nfe',
    titulo: 'Como emitir uma NF-e (produtos)',
    resumo: 'Nota de produtos transmitida à SEFAZ.',
    palavras: ['nota', 'nfe', 'danfe', 'sefaz', 'certificado'],
    passos: [
      'Envie o certificado digital A1 em Configurações → Fiscal.',
      'Abra NF-e e clique em “Nova NF-e”.',
      'Escolha a natureza da operação e o destinatário, e adicione os itens.',
      'Informe o transporte e clique em “Transmitir à SEFAZ”.',
      'Quando autorizada, baixe o DANFE em PDF.',
    ],
  },

  // ───────────── INTRO ─────────────
  {
    id: 'i-config', versao: 'intro', href: '/intro/configuracoes',
    titulo: 'Como preencher os dados da loja',
    resumo: 'Aparecem no comprovante de venda e no recibo do fornecedor.',
    palavras: ['loja', 'logo', 'cnpj', 'margem', 'validade', 'recibo', 'configurar'],
    passos: [
      'Abra Configurações no menu.',
      'Informe nome da loja, CNPJ ou CPF, telefone e endereço, e envie a logo.',
      'Defina a margem de lucro padrão e quantos dias antes avisar sobre validade.',
      'Se quiser, mude o texto do recibo e salve.',
    ],
  },
  {
    id: 'i-fornecedor', versao: 'intro', href: '/intro/fornecedores',
    titulo: 'Como cadastrar um fornecedor',
    resumo: 'Necessário antes de registrar uma entrada de mercadoria.',
    palavras: ['fornecedor', 'consignado', 'whatsapp'],
    passos: [
      'Abra Fornecedores e clique em “Novo Fornecedor”.',
      'Informe o nome e o telefone. O telefone é usado como WhatsApp para enviar o acerto.',
      'Salve.',
    ],
  },
  {
    id: 'i-produto', versao: 'intro', href: '/intro/produtos',
    titulo: 'Como cadastrar um produto',
    resumo: 'Código de barras, custo, margem e preço de venda.',
    palavras: ['produto', 'codigo de barras', 'plu', 'preco', 'margem'],
    passos: [
      'Abra Produtos e clique em “Novo produto”.',
      'Informe o nome e o código de barras. Sem código, o sistema cria um PLU curto.',
      'Informe custo e margem (o preço de venda é calculado) ou digite o preço direto.',
      'Defina o estoque mínimo e salve.',
    ],
  },
  {
    id: 'i-entrada', versao: 'intro', href: '/intro/entrada',
    titulo: 'Como registrar a entrada de mercadoria',
    resumo: 'É assim que o produto entra no estoque.',
    palavras: ['entrada', 'mercadoria', 'consignado', 'estoque', 'compra', 'validade'],
    passos: [
      'Abra Entrada de mercadoria e clique em “Nova entrada”.',
      'Escolha o fornecedor e a condição: À vista, A prazo ou Consignado.',
      'Se for a prazo, informe o vencimento e as parcelas.',
      'Busque cada produto recebido por nome, código de barras ou PLU e informe custo, margem e validade.',
      'Salve. O estoque é atualizado.',
    ],
  },
  {
    id: 'i-abrir-caixa', versao: 'intro', href: '/intro/caixa',
    titulo: 'Como abrir o caixa do dia',
    resumo: 'Sem o caixa aberto, o PDV não vende.',
    palavras: ['abrir caixa', 'troco', 'operador'],
    passos: [
      'Abra Caixa do dia.',
      'Informe o nome do operador e o troco inicial.',
      'Abra o caixa e clique em “Ir para o PDV”.',
    ],
  },
  {
    id: 'i-vender', versao: 'intro', href: '/intro/pdv',
    titulo: 'Como fazer uma venda no PDV',
    resumo: 'Do produto ao comprovante.',
    palavras: ['venda', 'pdv', 'fiado', 'pix', 'cartao', 'dinheiro', 'troco', 'whatsapp'],
    passos: [
      'Com o caixa aberto, leia o código de barras ou digite o nome do produto.',
      'Se quiser, escolha o cliente e dê desconto. Para vender fiado, o cliente é obrigatório.',
      'Escolha a forma de pagamento: Dinheiro, Pix, Cartão de Crédito, Cartão de Débito ou Fiado. É possível usar mais de uma.',
      'Conclua a venda e envie o comprovante pelo WhatsApp, se quiser.',
      'Precisa atender outro cliente no meio? Use “Pausar” e retome depois.',
    ],
  },
  {
    id: 'i-fechar-caixa', versao: 'intro', href: '/intro/caixa',
    titulo: 'Como fechar o caixa',
    resumo: 'Compare o esperado com o que você contou.',
    palavras: ['fechar caixa', 'sangria', 'suprimento', 'fechamento', 'diferenca'],
    passos: [
      'Durante o dia, use “Registrar Sangria” para retiradas e “Registrar Suprimento” para reforço de troco.',
      'No fim do dia, abra Caixa do dia e vá em Fechamento de Caixa.',
      'Informe o valor contado e clique em “Fechar Caixa”. O sistema mostra a diferença.',
    ],
  },
  {
    id: 'i-acerto', versao: 'intro', href: '/intro/acertos',
    titulo: 'Como fazer o acerto com o fornecedor',
    resumo: 'Feche o que foi vendido em consignação e gere o recibo.',
    palavras: ['acerto', 'consignado', 'recibo', 'fornecedor', 'devolver', 'trocar'],
    passos: [
      'Abra Acerto com fornecedor e clique em “Novo acerto”.',
      'Escolha o fornecedor e o período. O sistema lista o que foi vendido.',
      'Para o saldo que ficou na loja, escolha: manter, devolver ou trocar (com nova validade).',
      'Confira o valor a pagar ao fornecedor e salve.',
      'Envie o recibo por WhatsApp, link ou imprima. O fornecedor confirma.',
    ],
  },
  {
    id: 'i-estoque', versao: 'intro', href: '/intro/estoque',
    titulo: 'Como ajustar o saldo de um lote',
    resumo: 'Corrija perda, quebra, vencimento ou contagem.',
    palavras: ['ajuste', 'perda', 'quebra', 'vencido', 'lote', 'validade'],
    passos: [
      'Abra Estoque e encontre o produto e o lote.',
      'Clique em “Ajustar saldo”.',
      'Informe a quantidade a somar ou retirar (ex.: -2 retira 2 unidades).',
      'Escreva o motivo e salve.',
    ],
  },
  {
    id: 'i-contas', versao: 'intro', href: '/intro/contas-pagar',
    titulo: 'Como ver o que devo aos fornecedores',
    resumo: 'Vencido, a vencer e consignado a acertar.',
    palavras: ['contas', 'pagar', 'devo', 'vencido', 'fornecedor'],
    passos: [
      'Abra Contas a pagar.',
      'Veja os totais: vencidas, vencem em 7 dias e consignado a acertar.',
      'Na tabela “Quanto devo a cada fornecedor”, confira o saldo de cada um.',
    ],
  },
  {
    id: 'i-relatorio', versao: 'intro', href: '/intro/relatorios',
    titulo: 'Como gerar um relatório',
    resumo: 'Vendas, contas, estoque, validade, caixa e acertos.',
    palavras: ['relatorio', 'csv', 'excel', 'pdf', 'imprimir', 'vendas'],
    passos: [
      'Abra Relatórios e escolha o relatório.',
      'Informe o período (ou, no de validade, o “Vencendo até”).',
      'Use “Excel (CSV)” para baixar ou “Imprimir / PDF”.',
    ],
  },
]

/** Sinônimos por tela, para a busca achar pelo que a pessoa quer fazer. */
export const PALAVRAS: Record<string, string[]> = {
  '/dashboard': ['inicio', 'resumo', 'saldo'],
  '/transactions': ['lancamento', 'receita', 'despesa', 'categoria'],
  '/contas-receber': ['cobrar', 'cliente devendo', 'parcela'],
  '/contas-pagar': ['boleto', 'despesa', 'fornecedor'],
  '/orcamentos': ['proposta', 'pdf'],
  '/relatorios': ['csv', 'inadimplencia'],
  '/configuracoes': ['senha', 'assinatura', 'perfil', 'logo', 'categoria'],
  '/intro': ['inicio', 'resumo'],
  '/intro/pdv': ['venda', 'fiado', 'balcao'],
  '/intro/caixa': ['sangria', 'suprimento', 'troco'],
  '/intro/entrada': ['consignado', 'compra', 'mercadoria'],
  '/intro/acertos': ['consignado', 'recibo'],
  '/intro/estoque': ['validade', 'lote'],
}

export function roteirosDa(versao: VersaoAjuda, premium = false): Roteiro[] {
  return COMO_FAZER.filter((r) => r.versao === versao && (!r.premium || premium))
}
