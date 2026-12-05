'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Printer, Copy, Loader2, Package, Wrench, Share2, Download, MessageCircle, Mail } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { getPedidoComItens } from '@/lib/supabase/pedidos'
import { getFiscalConfig } from '@/lib/supabase/fiscal'
import { getIntroConfig } from '@/lib/intro/config'
import { getPerfilEmpresa, type PerfilEmpresa } from '@/lib/supabase/perfil-empresa'
import { gerarPdfDeElemento } from '@/lib/pdf/gerar-pdf-elemento'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { montarLinkOrcamento } from '@/lib/orcamento/link'
import { abrirWhatsApp, telefoneParaWhatsApp } from '@/lib/intro/vendas'
import { useToast } from '@/components/ui/toast'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { FiscalConfig, Pedido, PedidoItem } from '@/types'

// Nome do arquivo para achar o orçamento nas pastas: orcamento-<cliente>-<número>-<ano>.pdf
// (ex.: orcamento-Mario-Hangar-Aeroporto-024-2026.pdf). O número já vem como "024-2026".
function nomeArquivoOrcamento(pedido: Pick<Pedido, 'numero_sequencial' | 'clientes'>): string {
  const cliente = (pedido.clientes?.nome ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')   // tira acentos
    .replace(/[^A-Za-z0-9]+/g, '-')                        // espaços e símbolos viram hífen
    .replace(/^-+|-+$/g, '')
    .slice(0, 50)
    .replace(/-+$/g, '')
  return `orcamento-${cliente ? cliente + '-' : ''}${pedido.numero_sequencial}.pdf`
}

interface Props {
  /** Rota da lista de orçamentos: '/orcamentos' (PRO/PREMIUM) ou '/intro/orcamentos' (INTRO). */
  basePath: string
  /** No INTRO o cabeçalho vem de intro_config (a loja não tem perfil/config fiscal). */
  intro?: boolean
}

export function OrcamentoPdfView({ basePath, intro = false }: Props) {
  const params = useParams()
  const pedidoId = params.id as string
  const { toast } = useToast()

  const [pedido, setPedido] = useState<Pedido | null>(null)
  const [itens, setItens] = useState<PedidoItem[]>([])
  const [fiscalConfig, setFiscalConfig] = useState<FiscalConfig | null>(null)
  const [perfil, setPerfil] = useState<PerfilEmpresa | null>(null)
  const [loading, setLoading] = useState(true)
  const [gerandoPdf, setGerandoPdf] = useState(false)
  const [compartilharAberto, setCompartilharAberto] = useState(false)
  const [baixandoPdf, setBaixandoPdf] = useState(false)
  // PDF gerado em segundo plano assim que a tela abre: compartilhar precisa ser imediato,
  // porque o navegador só libera o compartilhamento logo após o clique.
  const pdfPronto = useRef<File | null>(null)

  const fetchTudo = useCallback(async () => {
    if (!pedidoId) return
    setLoading(true)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const [resultado, fiscal, perfilEmpresa, cfgIntro] = await Promise.all([
        getPedidoComItens(user.id, pedidoId),
        getFiscalConfig(user.id),
        getPerfilEmpresa(user.id),
        intro ? getIntroConfig(user.id) : Promise.resolve(null),
      ])
      if (resultado) {
        setPedido(resultado.pedido)
        setItens(resultado.itens)
      }
      if (cfgIntro && !fiscal) {
        // INTRO: usa os dados da loja (Configurações do Intro) no cabeçalho do PDF
        setFiscalConfig({
          id: '', user_id: user.id,
          razao_social: cfgIntro.nome_loja,
          cnpj: cfgIntro.cnpj_cpf,
          telefone: cfgIntro.telefone,
          logradouro: cfgIntro.endereco,
          logo_url: cfgIntro.logo_url,
          mostrar_logo: true, mostrar_cnpj: true, mostrar_endereco: true, mostrar_telefone: true, mostrar_email: true,
        })
      } else {
        setFiscalConfig(fiscal)
      }
      setPerfil(perfilEmpresa)
    } catch {
      toast('Erro ao carregar orçamento', 'error')
    } finally {
      setLoading(false)
    }
  }, [pedidoId, toast, intro])

  useEffect(() => { fetchTudo() }, [fetchTudo])

  // O título da página vira o nome sugerido do arquivo ao salvar em PDF
  useEffect(() => {
    if (!pedido) return
    const anterior = document.title
    // Também é o nome sugerido ao usar "Imprimir / Salvar PDF"
    document.title = nomeArquivoOrcamento(pedido).replace(/\.pdf$/, '')
    return () => { document.title = anterior }
  }, [pedido])

  useEffect(() => {
    if (loading || !pedido) return
    pdfPronto.current = null
    const t = setTimeout(() => {
      gerarPdfDeElemento('orcamento-doc', nomeArquivoOrcamento(pedido))
        .then((f) => { pdfPronto.current = f })
        .catch(() => { pdfPronto.current = null })
    }, 600)
    return () => clearTimeout(t)
  }, [loading, pedido, itens, perfil, fiscalConfig])

  const nomeEmpresaLink = perfil?.nome_fantasia || fiscalConfig?.razao_social || ''
  const linkPublico = pedido && typeof window !== 'undefined'
    ? montarLinkOrcamento(window.location.origin, nomeEmpresaLink, pedido.numero_sequencial, pedido.token_publico)
    : ''

  async function handleCopiarLink() {
    if (!linkPublico) return
    try {
      await navigator.clipboard.writeText(linkPublico)
      toast('Link copiado!', 'success')
    } catch {
      toast('Erro ao copiar link', 'error')
    }
  }

  const podeCompartilhar = true

  async function compartilharApenasLink() {
    if (!pedido || !linkPublico) return
    // Não passar `text` junto com `url`: no WhatsApp Android, quando os dois
    // campos vêm preenchidos, o app costuma concatenar tudo num único bloco
    // de texto solto (o link deixa de virar card/clicável automaticamente).
    // Passando só `url`, o próprio app de destino trata como link de verdade.
    if (!navigator.share) {
      // Navegador sem compartilhamento nativo (ex.: alguns desktops): copia o link
      await navigator.clipboard.writeText(linkPublico)
      toast('Link copiado! Cole no WhatsApp ou e-mail do cliente.', 'success')
      return
    }
    await navigator.share({
      title: `Orçamento Nº ${pedido.numero_sequencial}`,
      url: linkPublico,
    })
  }

  async function handleCompartilhar() {
    if (!pedido || !linkPublico) return
    setGerandoPdf(true)
    try {
      // Usa o PDF já pronto (compartilhar tem de acontecer logo após o clique);
      // só gera na hora se ele ainda não ficou pronto.
      let arquivoPdf: File | null = pdfPronto.current
      if (!arquivoPdf) {
        try {
          arquivoPdf = await gerarPdfDeElemento('orcamento-doc', nomeArquivoOrcamento(pedido))
        } catch {
          // Falha na geração do PDF (html2canvas/jsPDF) — segue para o fallback de link.
          arquivoPdf = null
        }
      }

      const podeCompartilharArquivo = arquivoPdf
        && typeof navigator.canShare === 'function'
        && navigator.canShare({ files: [arquivoPdf] })

      if (arquivoPdf && podeCompartilharArquivo) {
        try {
          await navigator.share({
            title: `Orçamento Nº ${pedido.numero_sequencial}`,
            files: [arquivoPdf],
          })
          return
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') return
          // Falha ao compartilhar o arquivo — tenta o fallback de link antes de desistir.
        }
      }

      // Fallback: navegador/dispositivo sem suporte a compartilhar arquivos, ou
      // falha na geração/compartilhamento do PDF — mantém o comportamento
      // original de compartilhar apenas o link, para nunca deixar o botão morto.
      await compartilharApenasLink()
    } catch (err) {
      // AbortError: usuário cancelou o compartilhamento nativo — não é um erro real, não mostra toast.
      if (err instanceof Error && err.name === 'AbortError') return
      // Último recurso: se nada funcionou, ao menos copia o link
      try {
        await navigator.clipboard.writeText(linkPublico)
        toast('Não foi possível abrir o compartilhamento — o link foi copiado.', 'success')
      } catch {
        toast('Erro ao compartilhar', 'error')
      }
    } finally {
      setGerandoPdf(false)
    }
  }

  async function handleBaixarPdf() {
    if (!pedido) return
    setBaixandoPdf(true)
    try {
      const arquivoPdf = pdfPronto.current ?? await gerarPdfDeElemento('orcamento-doc', nomeArquivoOrcamento(pedido))
      const url = URL.createObjectURL(arquivoPdf)
      const link = document.createElement('a')
      link.href = url
      link.download = arquivoPdf.name
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Erro ao gerar PDF:', err)
      toast('Erro ao gerar PDF', 'error')
    } finally {
      setBaixandoPdf(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-gray-400">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />Carregando...
      </div>
    )
  }

  if (!pedido) {
    return (
      <div className="max-w-lg mx-auto mt-16 text-center space-y-4">
        <p className="text-xl font-bold text-gray-900">Orçamento não encontrado</p>
        <p className="text-sm text-gray-500">Não há orçamento com este identificador ou ele foi removido.</p>
        <Button asChild variant="outline">
          <Link href={basePath}><ArrowLeft className="h-4 w-4 mr-2" />Voltar aos Orçamentos</Link>
        </Button>
      </div>
    )
  }

  const itensServico = itens.filter(i => i.tipo === 'servico')
  const itensProduto = itens.filter(i => i.tipo === 'produto')
  const subtotalServicos = itensServico.reduce((s, i) => s + i.subtotal, 0)
  const subtotalProdutos = itensProduto.reduce((s, i) => s + i.subtotal, 0)

  // Nome fantasia (perfil_empresa) é o nome comercial que o cliente reconhece;
  // fiscal_config só guarda razão social, sem campo de nome fantasia — por
  // isso a logo enviada e o nome fantasia vêm sempre de perfil_empresa,
  // com fiscal_config como fallback (ex.: URL de logo colada manualmente).
  const nomeEmpresa = perfil?.nome_fantasia || fiscalConfig?.razao_social || 'Empresa'
  const logoUrl = perfil?.logo_url || fiscalConfig?.logo_url || null
  const mostrarLogo      = fiscalConfig?.mostrar_logo ?? true
  const mostrarCnpj      = fiscalConfig?.mostrar_cnpj ?? true
  const mostrarEndereco  = fiscalConfig?.mostrar_endereco ?? true
  const mostrarTelefone  = fiscalConfig?.mostrar_telefone ?? true
  const mostrarEmail     = fiscalConfig?.mostrar_email ?? true
  const enderecoCompleto = [fiscalConfig?.logradouro, fiscalConfig?.numero, fiscalConfig?.bairro, fiscalConfig?.municipio, fiscalConfig?.uf]
    .filter(Boolean)
    .join(', ')

  // Endereço do cliente (só aparece quando preenchido no cadastro)
  const c = pedido.clientes
  const ruaNumero = [c?.endereco, c?.numero].filter(Boolean).join(', ')
  const cidadeUf = [c?.cidade, c?.estado].filter(Boolean).join('/')
  const enderecoCliente = [ruaNumero, c?.complemento, c?.bairro, cidadeUf, c?.cep ? `CEP ${c.cep}` : '']
    .filter(Boolean)
    .join(' - ')

  const primeiroNome = (pedido.clientes?.nome ?? '').trim().split(/\s+/)[0]
  const mensagemCompartilhar = `Olá${primeiroNome ? `, ${primeiroNome}` : ''}! Segue o orçamento Nº ${pedido.numero_sequencial} da ${nomeEmpresa}.

Para ver os detalhes e aprovar, é só abrir o link:
${linkPublico}`

  const descontoAplicado = pedido.desconto_tipo === 'percentual'
    ? pedido.subtotal * (pedido.desconto_valor / 100)
    : pedido.desconto_valor

  return (
    <div className="max-w-3xl mx-auto space-y-3 print:max-w-none print:space-y-0">
      {/* margem 0 na página remove o cabeçalho e o rodapé que o navegador imprime (título do site, data e endereço) */}
      <style>{`@media print { @page { size: A4; margin: 0 } body { margin: 0 } #orcamento-doc { margin: 10mm; } }`}</style>

      {/* Barra de ações */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 print:hidden">
        <Button variant="ghost" size="sm" asChild className="self-start">
          <Link href={`${basePath}/${pedido.id}`}><ArrowLeft className="h-4 w-4 mr-1" />Voltar</Link>
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleCopiarLink} className="flex-1 sm:flex-none min-w-[calc(50%-0.25rem)] sm:min-w-0">
            <Copy className="h-4 w-4 mr-1" />Copiar link
          </Button>
          {podeCompartilhar && (
            <Button variant="outline" size="sm" onClick={() => setCompartilharAberto(true)} disabled={gerandoPdf} className="flex-1 sm:flex-none min-w-[calc(50%-0.25rem)] sm:min-w-0">
              {gerandoPdf
                ? <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                : <Share2 className="h-4 w-4 mr-1" />}
              Compartilhar
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={handleBaixarPdf} disabled={baixandoPdf} className="flex-1 sm:flex-none min-w-[calc(50%-0.25rem)] sm:min-w-0">
            {baixandoPdf
              ? <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              : <Download className="h-4 w-4 mr-1" />}
            Baixar PDF
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()} className="flex-1 sm:flex-none min-w-[calc(50%-0.25rem)] sm:min-w-0">
            <Printer className="h-4 w-4 mr-1" />Imprimir / Salvar PDF
          </Button>
        </div>
      </div>

      {/* Documento Orçamento */}
      <div className="doc-papel bg-white text-gray-900 border-2 border-gray-700 text-[11px]" id="orcamento-doc">

        {/* Cabeçalho da empresa */}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px] border-b-2 border-gray-700">
          <div className="p-3 sm:border-r border-b sm:border-b-0 border-gray-700 flex items-center gap-3">
            {mostrarLogo && logoUrl && (
              <div className="w-14 h-14 shrink-0 border border-gray-300 rounded overflow-hidden flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img id="orcamento-logo" src={logoUrl} alt="Logo" crossOrigin="anonymous" className="w-full h-full object-contain p-1" />
              </div>
            )}
            <div className="space-y-0.5">
              <p className="font-bold text-base text-gray-900 leading-tight">{nomeEmpresa}</p>
              {perfil?.nome_fantasia && fiscalConfig?.razao_social && fiscalConfig.razao_social !== perfil.nome_fantasia && (
                <p className="text-[9px] text-gray-500 leading-tight">{fiscalConfig.razao_social}</p>
              )}
              {mostrarCnpj && fiscalConfig?.cnpj && <p>CNPJ: <strong>{fiscalConfig.cnpj}</strong></p>}
              {mostrarEndereco && enderecoCompleto && <p>Endereço: <strong>{enderecoCompleto}</strong></p>}
              <div className="flex gap-4">
                {mostrarTelefone && fiscalConfig?.telefone && <p>Telefone: <strong>{fiscalConfig.telefone}</strong></p>}
                {mostrarEmail && fiscalConfig?.email && <p>E-mail: <strong>{fiscalConfig.email}</strong></p>}
              </div>
            </div>
          </div>
          <div className="flex sm:block divide-x sm:divide-x-0 sm:divide-y divide-gray-700">
            <div className="flex-1 px-3 py-2 text-center">
              <p className="text-[8px] text-gray-500 uppercase font-bold leading-none mb-0.5">Orçamento Nº</p>
              <p className="font-bold text-gray-900 text-sm">{pedido.numero_sequencial}</p>
            </div>
            <div className="flex-1 px-3 py-2 text-center">
              <p className="text-[8px] text-gray-500 uppercase font-bold leading-none mb-0.5">Data</p>
              <p className="font-bold text-gray-900 text-sm">{formatDate(pedido.data_pedido)}</p>
            </div>
            {pedido.vendedor && (
              <div className="flex-1 px-3 py-2 text-center">
                <p className="text-[8px] text-gray-500 uppercase font-bold leading-none mb-0.5">Vendedor</p>
                <p className="font-bold text-gray-900 text-xs break-words leading-tight">{pedido.vendedor}</p>
              </div>
            )}
          </div>
        </div>

        {/* Título */}
        <div className="border-b-2 border-gray-700 bg-gray-50 py-2 text-center">
          <p className="font-bold text-base text-gray-900 tracking-wide">ORÇAMENTO Nº {pedido.numero_sequencial}</p>
          {pedido.titulo && <p className="text-[11px] text-gray-600 mt-0.5">{pedido.titulo}</p>}
        </div>

        {/* Cliente */}
        <div className="border-b border-gray-700">
          <div className="bg-gray-100 px-4 py-1 border-b border-gray-400">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-700 text-center">Cliente</p>
          </div>
          <div className="p-3 space-y-0.5 text-[11px]">
            <p>
              Nome: <strong>{pedido.clientes?.nome ?? '—'}</strong>
              {pedido.clientes?.cpf_cnpj && (
                <span className="ml-4">
                  {pedido.clientes.cpf_cnpj.replace(/\D/g, '').length > 11 ? 'CNPJ' : 'CPF'}: <strong>{pedido.clientes.cpf_cnpj}</strong>
                </span>
              )}
            </p>
            {(pedido.clientes?.telefone || pedido.clientes?.email) && (
              <p>
                {pedido.clientes?.telefone && <>Telefone: <strong>{pedido.clientes.telefone}</strong></>}
                {pedido.clientes?.email && (
                  <span className={pedido.clientes?.telefone ? 'ml-4' : ''}>E-mail: <strong>{pedido.clientes.email}</strong></span>
                )}
              </p>
            )}
            {enderecoCliente && <p>Endereço: <strong>{enderecoCliente}</strong></p>}
          </div>
        </div>

        {/* Serviços */}
        {itensServico.length > 0 && (
          <div className="border-b border-gray-700">
            <div className="bg-gray-100 px-4 py-1 border-b border-gray-400">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-700 text-center">Serviços</p>
            </div>
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-50 text-[9px] uppercase text-gray-600">
                  <th className="text-left px-3 py-1.5 border-b border-gray-400">Descrição</th>
                  <th className="text-right px-3 py-1.5 border-b border-gray-400 w-24">Preço Unit.</th>
                  <th className="text-center px-3 py-1.5 border-b border-gray-400 w-16">Qtd.</th>
                  <th className="text-right px-3 py-1.5 border-b border-gray-400 w-24">Preço</th>
                </tr>
              </thead>
              <tbody>
                {itensServico.map((item) => (
                  <tr key={item.id} className="border-b border-gray-200">
                    <td className="px-3 py-1.5">
                      <span className="inline-flex items-center gap-1">
                        <Wrench className="h-3 w-3 text-purple-500" />
                        {item.nome_item}
                      </span>
                    </td>
                    <td className="text-right px-3 py-1.5">{formatCurrency(item.preco_unitario)}</td>
                    <td className="text-center px-3 py-1.5">{item.quantidade}</td>
                    <td className="text-right px-3 py-1.5 font-medium">{formatCurrency(item.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-50 border-t border-gray-400">
                  <td colSpan={3} className="text-right px-3 py-1.5 font-medium text-gray-600">Subtotal Serviços</td>
                  <td className="text-right px-3 py-1.5 font-bold text-gray-900">{formatCurrency(subtotalServicos)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {/* Produtos */}
        {itensProduto.length > 0 && (
          <div className="border-b border-gray-700">
            <div className="bg-gray-100 px-4 py-1 border-b border-gray-400">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-700 text-center">Produtos</p>
            </div>
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-50 text-[9px] uppercase text-gray-600">
                  <th className="text-left px-3 py-1.5 border-b border-gray-400">Descrição</th>
                  <th className="text-right px-3 py-1.5 border-b border-gray-400 w-24">Preço Unit.</th>
                  <th className="text-center px-3 py-1.5 border-b border-gray-400 w-16">Qtd.</th>
                  <th className="text-right px-3 py-1.5 border-b border-gray-400 w-24">Preço</th>
                </tr>
              </thead>
              <tbody>
                {itensProduto.map((item) => (
                  <tr key={item.id} className="border-b border-gray-200">
                    <td className="px-3 py-1.5">
                      <span className="inline-flex items-center gap-1">
                        <Package className="h-3 w-3 text-blue-500" />
                        {item.nome_item}
                      </span>
                    </td>
                    <td className="text-right px-3 py-1.5">{formatCurrency(item.preco_unitario)}</td>
                    <td className="text-center px-3 py-1.5">{item.quantidade}</td>
                    <td className="text-right px-3 py-1.5 font-medium">{formatCurrency(item.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-50 border-t border-gray-400">
                  <td colSpan={3} className="text-right px-3 py-1.5 font-medium text-gray-600">Subtotal Produtos</td>
                  <td className="text-right px-3 py-1.5 font-bold text-gray-900">{formatCurrency(subtotalProdutos)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {itens.length === 0 && (
          <div className="border-b border-gray-700 text-center px-3 py-6 text-gray-400">Nenhum item</div>
        )}

        {/* Totais */}
        <div className="border-b-2 border-gray-700 bg-gray-50 p-3">
          <div className="ml-auto max-w-xs space-y-1 text-[11px]">
            {itensServico.length > 0 && (
              <div className="flex justify-between"><span className="text-gray-600">Serviços</span><span className="font-medium text-gray-900">{formatCurrency(subtotalServicos)}</span></div>
            )}
            {itensProduto.length > 0 && (
              <div className="flex justify-between"><span className="text-gray-600">Produtos</span><span className="font-medium text-gray-900">{formatCurrency(subtotalProdutos)}</span></div>
            )}
            <div className="flex justify-between pt-1 border-t border-gray-300"><span className="text-gray-600">Subtotal</span><span className="font-medium text-gray-900">{formatCurrency(pedido.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-gray-600">Desconto</span><span className="font-medium text-red-600">- {formatCurrency(descontoAplicado)}</span></div>
            <div className="flex justify-between text-sm pt-1 border-t border-gray-300"><span className="font-bold text-gray-900">Total</span><span className="font-bold text-blue-700">{formatCurrency(pedido.total)}</span></div>
          </div>
        </div>

        {/* Título, Condições, Garantia e Informações */}
        {(pedido.condicoes_pagamento || pedido.garantia || pedido.informacoes_adicionais) && (
          <div className="border-b border-gray-700">
            <div className="bg-gray-100 px-4 py-1 border-b border-gray-400">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-700 text-center">Título, Condições, Garantia e Informações</p>
            </div>
            <div className="p-3 space-y-2 text-[11px]">
              {pedido.condicoes_pagamento && (
                <div>
                  <p className="text-[9px] uppercase font-bold text-gray-500 mb-0.5">Condições de Pagamento</p>
                  <p className="whitespace-pre-wrap">{pedido.condicoes_pagamento}</p>
                </div>
              )}
              {pedido.garantia && (
                <div>
                  <p className="text-[9px] uppercase font-bold text-gray-500 mb-0.5">Garantia</p>
                  <p className="whitespace-pre-wrap">{pedido.garantia}</p>
                </div>
              )}
              {pedido.informacoes_adicionais && (
                <div>
                  <p className="text-[9px] uppercase font-bold text-gray-500 mb-0.5">Informações Adicionais</p>
                  <p className="whitespace-pre-wrap">{pedido.informacoes_adicionais}</p>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* Compartilhar: opções diretas, sem depender da janela de compartilhamento do sistema (que falha em vários computadores) */}
      <Dialog open={compartilharAberto} onOpenChange={setCompartilharAberto}>
        <DialogContent className="max-w-sm print:hidden">
          <DialogHeader><DialogTitle>Compartilhar orçamento</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <p className="text-xs text-gray-500">O cliente recebe o link, vê o orçamento e pode aceitar online.</p>
            {telefoneParaWhatsApp(pedido.clientes?.telefone) && (
              <Button className="w-full justify-start bg-green-600 hover:bg-green-700 text-white" onClick={() => {
                abrirWhatsApp(pedido.clientes?.telefone, mensagemCompartilhar)
                setCompartilharAberto(false)
              }}>
                <MessageCircle className="h-4 w-4 mr-2" />WhatsApp de {pedido.clientes?.nome?.split(' ')[0]} ({pedido.clientes?.telefone})
              </Button>
            )}
            {/* Sem número (ou para outra pessoa): o WhatsApp abre a lista de contatos para escolher */}
            <Button className={`w-full justify-start ${telefoneParaWhatsApp(pedido.clientes?.telefone) ? 'bg-green-50 text-green-800 hover:bg-green-100 border border-green-200' : 'bg-green-600 hover:bg-green-700 text-white'}`} onClick={() => {
              abrirWhatsApp(null, mensagemCompartilhar)
              setCompartilharAberto(false)
            }}>
              <MessageCircle className="h-4 w-4 mr-2" />WhatsApp — escolher outro contato
            </Button>
            <Button variant="outline" className="w-full justify-start" onClick={() => {
              window.location.href = `mailto:?subject=${encodeURIComponent(`Orçamento Nº ${pedido.numero_sequencial} — ${nomeEmpresa}`)}&body=${encodeURIComponent(mensagemCompartilhar)}`
              setCompartilharAberto(false)
            }}>
              <Mail className="h-4 w-4 mr-2" />E-mail
            </Button>
            <Button variant="outline" className="w-full justify-start" onClick={() => { handleCopiarLink(); setCompartilharAberto(false) }}>
              <Copy className="h-4 w-4 mr-2" />Copiar link
            </Button>
            <Button variant="outline" className="w-full justify-start" onClick={() => { setCompartilharAberto(false); handleCompartilhar() }}>
              <Share2 className="h-4 w-4 mr-2" />Outros aplicativos (com PDF)
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
