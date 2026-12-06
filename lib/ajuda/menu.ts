/**
 * Textos do "Tutorial do menu": o que cada item é e o que faz, em linguagem simples.
 * Aparece quando o usuário marca "Ativar tutorial" no menu lateral.
 *
 * O SyncroMoney tem 3 versões e 2 menus:
 *  - Intro (loja com PDV, estoque e consignação)  → AJUDA_MENU_INTRO  (rotas /intro/...)
 *  - PRO e PREMIUM (financeiro, orçamentos, fiscal) → AJUDA_MENU_PADRAO (itens `premium` só aparecem no PREMIUM)
 *
 * Para mudar um texto, edite aqui. Só descreva o que a tela realmente faz.
 */

export type VersaoAjuda = 'intro' | 'padrao'

export interface AjudaMenu {
  titulo: string
  /** O que é esta tela. */
  oQueE: string
  /** O que dá para fazer nela. */
  oQueFaz: string
  /** Um conselho prático (opcional). */
  dica?: string
  /** Só existe no plano PREMIUM (some para quem é PRO). */
  premium?: boolean
}

export const AJUDA_MENU_PADRAO: Record<string, AjudaMenu> = {
  '/dashboard': {
    titulo: 'Dashboard',
    oQueE: 'A visão geral do seu dinheiro, a tela inicial do dia a dia.',
    oQueFaz: 'Mostra quanto você tem a receber e a pagar, o saldo das contas, alertas, o fluxo dos últimos 6 meses, as despesas por categoria e os vencimentos dos próximos dias.',
    dica: 'Comece o dia por aqui: veja primeiro o que está atrasado.',
  },
  '/fluxo-caixa': {
    titulo: 'Fluxo de Caixa',
    oQueE: 'O quadro de tudo que entrou e saiu das suas contas.',
    oQueFaz: 'Mostra saldo atual, entradas, saídas e o saldo projetado, por mês, trimestre, ano ou período livre, com o extrato detalhado. Dá para filtrar por uma conta.',
    dica: 'Use “Projetado” para ver como o saldo deve ficar até o fim do período.',
  },
  '/transactions': {
    titulo: 'Transações',
    oQueE: 'A lista dos lançamentos avulsos de receita e despesa.',
    oQueFaz: 'Registra uma receita ou despesa com valor, descrição, categoria, data e conta. Dá para filtrar, editar e excluir.',
    dica: 'Para cobranças e contas parceladas, use Contas a Receber e Contas a Pagar.',
  },
  '/contas-receber': {
    titulo: 'Contas a Receber',
    oQueE: 'O controle de tudo que os clientes vão pagar para você.',
    oQueFaz: 'Cria cobranças (à vista ou em parcelas), mostra o que está em aberto, atrasado ou recebido, e registra o recebimento de cada parcela.',
    dica: 'Cadastre o cliente antes. Para receber, clique em “Receber” na parcela.',
  },
  '/contas-pagar': {
    titulo: 'Contas a Pagar',
    oQueE: 'O controle das suas despesas e do que você precisa pagar.',
    oQueFaz: 'Cria despesas (à vista ou em parcelas), mostra o que está em aberto ou atrasado e registra o pagamento pela conta corrente ou pelo cartão.',
    dica: 'Para uma despesa fixa, como aluguel, lance vários meses de uma vez no número de parcelas.',
  },
  '/orcamentos': {
    titulo: 'Orçamentos',
    oQueE: 'As propostas que você envia aos clientes antes de fechar a venda.',
    oQueFaz: 'Monta o orçamento com produtos e serviços, gera o PDF e o link para enviar. O cliente aceita pelo link, sem criar conta.',
    dica: 'Dá para fazer tudo pelo celular, na frente do cliente.',
  },
  '/produtos': {
    titulo: 'Produtos',
    oQueE: 'O catálogo do que você vende.',
    oQueFaz: 'Cadastra produtos com nome, preço e código de barras. O mesmo catálogo serve para Orçamentos, Estoque e, no PREMIUM, para PDV e notas fiscais.',
    dica: 'Cadastre direito desde o começo: você não precisa refazer se mudar de plano.',
  },
  '/servicos': {
    titulo: 'Serviços',
    oQueE: 'O catálogo dos serviços que você presta.',
    oQueFaz: 'Cadastra cada serviço com nome, unidade, preço de custo e preço de venda, para usar nos Orçamentos e nas notas de serviço.',
  },
  '/estoque': {
    titulo: 'Estoque',
    oQueE: 'A posição de quanto você tem de cada produto.',
    oQueFaz: 'Mostra o saldo por produto, avisa os que estão abaixo do mínimo e lista as movimentações. Em “Ajustar Estoque” você corrige quebra, perda ou contagem física.',
    dica: 'Sempre informe o motivo do ajuste, para lembrar depois.',
  },
  '/contas-correntes': {
    titulo: 'Contas Correntes',
    oQueE: 'As suas contas bancárias e o caixa físico.',
    oQueFaz: 'Cadastra as contas com saldo inicial, mostra o extrato, faz transferência entre contas e permite ajustar o saldo.',
    dica: 'Cadastre ao menos uma conta: sem ela não dá para registrar recebimentos e pagamentos.',
  },
  '/cartoes': {
    titulo: 'Cartões',
    oQueE: 'Os seus cartões de crédito.',
    oQueFaz: 'Cadastra o cartão com limite, dia de vencimento e melhor dia de compra, mostra as faturas e leva você a criar a conta a pagar da fatura.',
  },
  '/clientes': {
    titulo: 'Clientes',
    oQueE: 'O cadastro de quem compra de você.',
    oQueFaz: 'Guarda os dados de pessoa física ou jurídica. Ao digitar o CNPJ, os dados da empresa são preenchidos sozinhos. O cliente é usado em Contas a Receber, Orçamentos e notas.',
    dica: 'O mínimo é nome e tipo. Você completa o resto depois.',
  },
  '/fornecedores': {
    titulo: 'Fornecedores',
    oQueE: 'O cadastro de quem vende para você.',
    oQueFaz: 'Guarda os dados e a categoria de cada fornecedor, para usar nas Contas a Pagar e filtrar as despesas.',
    dica: 'O fornecedor é opcional em Contas a Pagar, mas ajuda a organizar.',
  },
  '/transportadoras': {
    titulo: 'Transportadoras',
    oQueE: 'O cadastro das empresas que entregam as suas mercadorias.',
    oQueFaz: 'Guarda razão social, CNPJ, endereço e contato, para informar o transporte nas notas fiscais de produtos.',
  },
  '/relatorios': {
    titulo: 'Relatórios',
    oQueE: 'A análise detalhada das suas finanças.',
    oQueFaz: 'Gera os relatórios de Recebimentos, Pagamentos, Inadimplência e Fluxo de Caixa no período escolhido, para baixar em CSV ou imprimir.',
    dica: 'Use Inadimplência para saber quem está devendo.',
  },
  '/pdv': {
    titulo: 'PDV',
    oQueE: 'A frente de caixa para vender no balcão.',
    oQueFaz: 'Busca o produto por nome, código de barras ou PLU, monta a venda e recebe em dinheiro, cartão, Pix ou outras formas. O estoque baixa sozinho.',
    dica: 'É preciso abrir o caixa antes da primeira venda do dia. No Intro e no Pro o PDV é de controle e não emite documento fiscal.',
  },
  '/caixa': {
    titulo: 'Caixa',
    oQueE: 'O controle do turno de caixa do PDV.',
    oQueFaz: 'Abre o caixa com o troco inicial, registra sangria e suprimento e fecha o turno com o relatório de fechamento.',
  },
  '/nfe': {
    titulo: 'NF-e (Produtos)',
    oQueE: 'A nota fiscal eletrônica para venda de produtos.',
    oQueFaz: 'Emite a NF-e com destinatário, itens e transporte, transmite à SEFAZ e deixa o DANFE em PDF para baixar.',
    dica: 'Para emitir é preciso enviar o certificado digital A1 em Configurações → Fiscal.',
    premium: true,
  },
  '/nfse': {
    titulo: 'NFS-e (Serviços)',
    oQueE: 'A nota fiscal eletrônica de serviços.',
    oQueFaz: 'Emite a NFS-e direto pelo sistema, sem entrar no portal da prefeitura, e permite baixar o PDF da nota.',
    dica: 'Não precisa de certificado digital.',
    premium: true,
  },
  '/nfce': {
    titulo: 'NFC-e (Cupom Fiscal)',
    oQueE: 'O cupom fiscal eletrônico para venda ao consumidor.',
    oQueFaz: 'Guarda o CSC e emite o cupom das vendas do PDV Premium. Ainda em validação com nota real.',
    premium: true,
  },
  '/contabilidade': {
    titulo: 'Contabilidade',
    oQueE: 'As planilhas do mês para o seu contador.',
    oQueFaz: 'Escolha o mês e baixe a relação de notas, as vendas e serviços e o livro caixa. Abrem no Excel.',
    dica: 'Mande ao contador até o dia combinado de cada mês.',
    premium: true,
  },
  '/nfe-entradas': {
    titulo: 'NF-e de Entrada',
    oQueE: 'O registro das notas das mercadorias que você compra.',
    oQueFaz: 'Registra a nota de entrada, inclusive consultando pela chave de acesso, para a mercadoria entrar no estoque.',
    premium: true,
  },
  '/tutorial-fiscal': {
    titulo: 'Tutorial Fiscal',
    oQueE: 'O guia completo do plano PREMIUM.',
    oQueFaz: 'Explica passo a passo a ativação, o certificado A1, a numeração, a emissão de NFS-e e NF-e e o uso do PDV e do Caixa.',
    premium: true,
  },
  '/tutorial': {
    titulo: 'Tutorial (manual)',
    oQueE: 'O manual completo, do zero ao uso diário.',
    oQueFaz: 'Mostra a ordem certa para configurar o sistema, a rotina diária recomendada e as dúvidas frequentes.',
    dica: 'Para respostas rápidas, use a Central de Ajuda.',
  },
  '/ajuda': {
    titulo: 'Ajuda',
    oQueE: 'A Central de Ajuda.',
    oQueFaz: 'Reúne roteiros passo a passo, a explicação de cada tela e o acesso ao manual. Tem busca pelo que você quer fazer.',
    dica: 'Aperte Ctrl + K em qualquer tela para buscar.',
  },
  '/configuracoes': {
    titulo: 'Configurações',
    oQueE: 'Os dados da empresa e as preferências do sistema.',
    oQueFaz: 'Gerencia categorias, perfil da empresa (com logo), senha, assinatura e, no PREMIUM, a emissão fiscal.',
    dica: 'Preencha o perfil da empresa completo: ele aparece em orçamentos e relatórios.',
  },
}

export const AJUDA_MENU_INTRO: Record<string, AjudaMenu> = {
  '/intro': {
    titulo: 'Dashboard',
    oQueE: 'O resumo da sua loja hoje, a tela inicial.',
    oQueFaz: 'Mostra se o caixa está aberto, as vendas dos últimos 7 dias, as entradas do dia por forma de pagamento, o consignado a acertar, os alertas de estoque e os mais vendidos do mês.',
    dica: 'Comece o dia por aqui e abra o caixa se ainda estiver fechado.',
  },
  '/intro/orcamentos': {
    titulo: 'Orçamentos',
    oQueE: 'Onde você monta o orçamento do serviço e manda para o cliente pelo celular.',
    oQueFaz: 'Escolhe o cliente, adiciona serviços e materiais (do seu catálogo ou digitados na hora), aplica desconto e envia o PDF ou o link pelo WhatsApp. O cliente abre o link e aceita sem criar conta.',
    dica: 'Marque “Guardar nos meus itens” ao digitar um item: da próxima vez ele já aparece pronto.',
  },
  '/intro/pdv': {
    titulo: 'PDV',
    oQueE: 'A frente de caixa para vender no balcão.',
    oQueFaz: 'Busca o produto por código de barras, PLU ou nome, monta a venda e recebe em dinheiro, Pix, cartão ou fiado. Também pausa vendas e envia o comprovante pelo WhatsApp.',
    dica: 'Com um leitor de código de barras, basta passar o produto. O estoque baixa sozinho.',
  },
  '/intro/caixa': {
    titulo: 'Caixa do dia',
    oQueE: 'O controle do turno de caixa.',
    oQueFaz: 'Abre o caixa com o troco inicial, mostra as entradas por forma de pagamento, registra sangria e suprimento e fecha o dia comparando o esperado com o contado.',
    dica: 'Fiado não entra no caixa: ele fica em Contas a receber.',
  },
  '/intro/entrada': {
    titulo: 'Entrada de mercadoria',
    oQueE: 'O registro de tudo que os fornecedores entregam na loja.',
    oQueFaz: 'Registra o fornecedor, os produtos, o custo, a margem, a validade e como vai pagar: à vista, a prazo ou consignado.',
    dica: 'Consignado: você só paga o que vender, e nada é cobrado na entrada.',
  },
  '/intro/estoque': {
    titulo: 'Estoque',
    oQueE: 'O que há na loja, de quem é e até quando vale.',
    oQueFaz: 'Mostra o estoque próprio e o consignado, o valor de custo e de venda, a validade de cada lote e permite ajustar o saldo informando o motivo.',
    dica: 'Para entrar produto no estoque, use Entrada de mercadoria.',
  },
  '/intro/produtos': {
    titulo: 'Produtos',
    oQueE: 'O cadastro dos produtos da loja.',
    oQueFaz: 'Cadastra nome, código de barras, unidade, custo, margem, preço de venda e estoque mínimo. Se não houver código de barras, o sistema cria um PLU curto.',
    dica: 'A margem padrão pode ser definida em Configurações.',
  },
  '/intro/clientes': {
    titulo: 'Clientes',
    oQueE: 'O cadastro de quem compra na loja.',
    oQueFaz: 'Guarda os dados de cada cliente, que pode ser escolhido na venda do PDV, principalmente para vender fiado.',
  },
  '/intro/fornecedores': {
    titulo: 'Fornecedores',
    oQueE: 'O cadastro de quem entrega mercadoria na loja.',
    oQueFaz: 'Guarda os dados de cada fornecedor. O telefone é usado como WhatsApp para enviar o acerto.',
    dica: 'Cadastre o fornecedor antes de registrar a primeira entrada.',
  },
  '/intro/contas-pagar': {
    titulo: 'Contas a pagar',
    oQueE: 'O que a loja deve aos fornecedores.',
    oQueFaz: 'Mostra o que está vencido, o que vence em 7 dias, o consignado vendido a acertar e quanto você deve a cada fornecedor. Também permite criar e cancelar contas.',
  },
  '/intro/contas-receber': {
    titulo: 'Contas a receber',
    oQueE: 'O que os clientes devem à loja.',
    oQueFaz: 'Mostra o que está em aberto, as contas a prazo vencidas e a vencer, como as vendas no fiado. Também permite criar e cancelar contas.',
  },
  '/intro/acertos': {
    titulo: 'Acerto com fornecedor',
    oQueE: 'O fechamento do que foi vendido em consignação.',
    oQueFaz: 'Escolha o fornecedor e o período, veja o que foi vendido e decida o que fazer com o saldo na loja: manter, devolver ou trocar. Gera um recibo para o fornecedor confirmar.',
    dica: 'O recibo pode ser enviado por WhatsApp ou link, e o fornecedor confirma por lá.',
  },
  '/intro/relatorios': {
    titulo: 'Relatórios',
    oQueE: 'Os relatórios da loja.',
    oQueFaz: 'Escolha o relatório e o período e exporte para Excel (CSV) ou imprima. Há vendas, contas, estoque por fornecedor, validade, fechamentos de caixa e acertos.',
  },
  '/intro/ajuda': {
    titulo: 'Ajuda',
    oQueE: 'A Central de Ajuda.',
    oQueFaz: 'Reúne roteiros passo a passo e a explicação de cada tela. Tem busca pelo que você quer fazer.',
    dica: 'Aperte Ctrl + K em qualquer tela para buscar.',
  },
  '/intro/configuracoes': {
    titulo: 'Configurações',
    oQueE: 'Os dados da loja e as preferências do sistema.',
    oQueFaz: 'Define nome, logo, CNPJ ou CPF, telefone e endereço (que aparecem no comprovante e no recibo), a margem padrão, os dias de aviso de validade, o texto do recibo e a assinatura.',
    dica: 'Envie a logo da loja: ela aparece nos comprovantes.',
  },
}

export function ajudaDaVersao(versao: VersaoAjuda, premium = false): Record<string, AjudaMenu> {
  if (versao === 'intro') return AJUDA_MENU_INTRO
  return Object.fromEntries(
    Object.entries(AJUDA_MENU_PADRAO).filter(([, a]) => !a.premium || premium)
  )
}
