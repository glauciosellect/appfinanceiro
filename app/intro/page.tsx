'use client'

export const dynamic = 'force-dynamic'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, Boxes, Building2, Clock, Package, Settings, ShoppingCart, Wallet, Store, Receipt, Hash, Scale, CheckCircle, TrendingUp, CalendarClock, FileText } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import { carregarContextoSistema } from '@/lib/intro/sistema-client'
import { diasRestantesTrial, assinaturaAtiva } from '@/lib/supabase/assinatura'
import { carregarDashboard, executarRelatorio, type DashboardDados, type LinhaRelatorio } from '@/lib/intro/relatorios'
import { CardAgora, CardResumo, DashTitulo, EstadoPainel, GraficoMovimento, Rosca, Secao, TabelaDetalhe, CORES_CATEGORIA } from '@/components/dashboard/padrao'
import { DreIntro } from '@/components/dashboard/dre-intro'
import { usePeriodoUrl } from '@/lib/dashboard/use-periodo'
import { baixarCsvTabela, calcularPeriodo, diasDoIntervalo, fmtDataCurta, rotuloIntervalo, somarPorDia } from '@/lib/dashboard/periodo'

// Dashboard Padrão NuSystem aplicado ao SyncroMoney Intro.
// Usa só funções que já existem no banco (intro_dashboard e intro_relatorio).


interface Bruto {
  vendasA: LinhaRelatorio[]; vendasP: LinhaRelatorio[]
  movA: LinhaRelatorio[]; movP: LinhaRelatorio[]
  formas: LinhaRelatorio[]; produtos: LinhaRelatorio[]
}

export default function IntroDashboardPage() {
  const [agora, setAgora] = useState<DashboardDados | null>(null)
  const [bruto, setBruto] = useState<Bruto | null>(null)
  const [erro, setErro] = useState<{ tipo: 'erro' | 'negado'; msg?: string } | null>(null)
  const [diasTrial, setDiasTrial] = useState<number | null>(null)
  const [periodo, setPeriodo] = usePeriodoUrl()
  const [carregando, setCarregando] = useState(true)
  const [atualizadoEm, setAtualizadoEm] = useState<Date | null>(null)
  const [diaSel, setDiaSel] = useState<string | null>(null)
  const [formaSel, setFormaSel] = useState<string | null>(null)

  const per = useMemo(() => calcularPeriodo(periodo), [periodo])

  const carregar = useCallback(async () => {
    setCarregando(true)
    setErro(null)
    const { atual, anterior } = per
    const [d, vA, vP, mA, mP, fm, pr] = await Promise.all([
      carregarDashboard(),
      executarRelatorio('vendas_periodo', atual.ini, atual.fim),
      executarRelatorio('vendas_periodo', anterior.ini, anterior.fim),
      executarRelatorio('movimentacao_financeira', atual.ini, atual.fim),
      executarRelatorio('movimentacao_financeira', anterior.ini, anterior.fim),
      executarRelatorio('vendas_forma', atual.ini, atual.fim),
      executarRelatorio('vendas_produto', atual.ini, atual.fim),
    ])
    const e = d.erro || vA.erro || vP.erro || mA.erro || mP.erro || fm.erro || pr.erro
    if (e) setErro(/jwt|permission denied|n[aã]o autenticado/i.test(e) ? { tipo: 'negado' } : { tipo: 'erro', msg: 'O servidor não respondeu como esperado. Tente novamente em instantes.' })
    setAgora(d.dados)
    setBruto({ vendasA: vA.linhas, vendasP: vP.linhas, movA: mA.linhas, movP: mP.linhas, formas: fm.linhas, produtos: pr.linhas })
    setAtualizadoEm(new Date())
    setCarregando(false)
  }, [per])

  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga de dados ao mudar o período
  useEffect(() => { carregar() }, [carregar])

  useEffect(() => {
    carregarContextoSistema().then((ctx) => {
      if (ctx) setDiasTrial(assinaturaAtiva(ctx.assinatura) ? null : diasRestantesTrial(ctx.user.created_at))
    })
  }, [])

  const calc = useMemo(() => {
    if (!bruto) return null
    const n = (v: unknown) => Number(v) || 0
    const dias = diasDoIntervalo(per.atual)
    const tot = (l: LinhaRelatorio[], k: string) => l.reduce((s, r) => s + n(r[k]), 0)
    const vendasA = tot(bruto.vendasA, 'total'), vendasP = tot(bruto.vendasP, 'total')
    const qtdA = bruto.vendasA.length, qtdP = bruto.vendasP.length
    const entA = tot(bruto.movA, 'entrada'), entP = tot(bruto.movP, 'entrada')
    const saiA = tot(bruto.movA, 'saida'), saiP = tot(bruto.movP, 'saida')
    const serieVendas = somarPorDia(bruto.vendasA.map(r => ({ data: String(r.data), valor: n(r.total) })), dias)
    const serieQtd = somarPorDia(bruto.vendasA.map(r => ({ data: String(r.data), valor: 1 })), dias)
    const serieEnt = somarPorDia(bruto.movA.map(r => ({ data: String(r.data), valor: n(r.entrada) })), dias)
    const serieSai = somarPorDia(bruto.movA.map(r => ({ data: String(r.data), valor: n(r.saida) })), dias)
    const formas = bruto.formas.map((f, i) => ({ nome: String(f.forma), valor: n(f.total), cor: CORES_CATEGORIA[i % CORES_CATEGORIA.length] })).filter(f => f.valor > 0)
    return {
      dias, vendasA, vendasP, qtdA, qtdP, entA, entP, saiA, saiP,
      ticketA: qtdA ? vendasA / qtdA : 0, ticketP: qtdP ? vendasP / qtdP : 0,
      serieVendas, serieQtd, serieEnt, serieSai,
      serieRes: serieEnt.map((x, i) => x - serieSai[i]),
      serieTicket: serieVendas.map((x, i) => (serieQtd[i] ? x / serieQtd[i] : 0)),
      formas,
      produtos: bruto.produtos.slice(0, 5).map(p => ({ produto: String(p.produto), quantidade: n(p.quantidade), total: n(p.vendido) })),
    }
  }, [bruto, per])

  const vendasTabela = useMemo(() => (bruto?.vendasA ?? []).filter(l =>
    (!diaSel || String(l.data).slice(0, 10) === diaSel) && (!formaSel || String(l.formas ?? '').split(' + ').includes(formaSel))), [bruto, diaSel, formaSel])
  const movTabela = useMemo(() => (bruto?.movA ?? []).filter(l => !diaSel || String(l.data).slice(0, 10) === diaSel), [bruto, diaSel])
  const filtroTxt = [diaSel && `dia ${diaSel.split('-').reverse().join('/')}`, formaSel && `pagamento ${formaSel}`].filter(Boolean).join(' · ')

  const totalConsignado = agora?.consignado_a_acertar.reduce((s, c) => s + Number(c.valor), 0) ?? 0
  const atencaoEstoque = agora ? agora.lotes_vencidos + agora.lotes_vencendo + agora.estoque_baixo : 0
  const vencidos = agora ? Number(agora.a_pagar_vencido) + Number(agora.a_receber_vencido) : 0
  const semDados = !!agora && !!calc && calc.qtdA === 0 && agora.hoje_qtd === 0 && agora.mes_qtd === 0
  const ok = !carregando && !!calc && !!agora

  function exportarResumo() {
    if (!calc) return
    baixarCsvTabela(`resumo-loja-${per.atual.ini}_${per.atual.fim}`,
      ['Indicador', `Período atual (${per.atual.ini} a ${per.atual.fim})`, `Período anterior (${per.anterior.ini} a ${per.anterior.fim})`],
      [
        ['Vendas (R$)', calc.vendasA, calc.vendasP],
        ['Nº de vendas', calc.qtdA, calc.qtdP],
        ['Ticket médio (R$)', calc.ticketA, calc.ticketP],
        ['Entradas recebidas (R$)', calc.entA, calc.entP],
        ['Saídas pagas (R$)', calc.saiA, calc.saiP],
        ['Resultado (R$)', calc.entA - calc.saiA, calc.entP - calc.saiP],
      ])
  }

  const dadosGrafico = calc ? calc.dias.map((d, i) => ({ data: d, rotulo: fmtDataCurta(d), vendas: calc.serieVendas[i], entradas: calc.serieEnt[i], saidas: calc.serieSai[i] })) : []

  return (
    <div className="nc-fonte nc-fundo space-y-8 max-w-7xl mx-auto">
      <DashTitulo
        subtitulo={`Resultados da loja · ${rotuloIntervalo(per.atual)} · comparado a ${rotuloIntervalo(per.anterior)}`}
        periodo={periodo} onPeriodo={(p) => { setDiaSel(null); setFormaSel(null); setPeriodo(p) }}
        atualizadoEm={atualizadoEm} onAtualizar={carregar} atualizando={carregando} onExportar={exportarResumo} exportarDesabilitado={!calc || !!erro} />

      <Link href="/intro/orcamentos" className="flex items-center gap-3 rounded-2xl bg-emerald-600 px-4 min-h-16 text-white shadow-sm active:bg-emerald-700">
        <FileText className="h-6 w-6 shrink-0" />
        <span className="flex-1 font-bold text-base">Orçamentos: fazer um novo ou ver os enviados</span>
      </Link>

      {diasTrial !== null && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-900/20 dark:border-emerald-800 px-4 py-3">
          <Clock className="h-5 w-5 text-emerald-600 shrink-0" />
          <p className="text-sm text-emerald-800 dark:text-emerald-300 flex-1">
            {diasTrial > 0 ? `Você está no período grátis: restam ${diasTrial} ${diasTrial === 1 ? 'dia' : 'dias'}.` : 'Seu período grátis terminou.'}
          </p>
          <Link href="/assinar" className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap">Assinar — R$ 57,90/mês</Link>
        </div>
      )}

      {erro ? <EstadoPainel tipo={erro.tipo} mensagem={erro.msg} onTentar={carregar} /> : (<>
      <Secao titulo="Agora">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <CardAgora icone={Store} titulo="Caixa" carregando={!ok} href="/intro/caixa"
            tom={agora?.caixa_aberto ? 'verde' : 'ambar'} destaque={!!agora && !agora.caixa_aberto}
            valor={agora?.caixa_aberto ? 'Aberto' : 'Fechado'}
            sub={agora?.caixa_aberto ? 'vendendo agora — clique para ver' : 'abra o caixa para vender'} />
          <CardAgora icone={ShoppingCart} titulo="Vendas hoje" tom="verde" carregando={!ok} href="/intro/pdv"
            valor={formatCurrency(Number(agora?.hoje_total ?? 0))} sub={`${agora?.hoje_qtd ?? 0} venda(s) hoje`} />
          <CardAgora icone={AlertTriangle} titulo="Contas vencidas" tom="ambar" carregando={!ok} destaque={vencidos > 0}
            href={Number(agora?.a_pagar_vencido ?? 0) > 0 ? '/intro/contas-pagar' : '/intro/contas-receber'}
            valor={formatCurrency(vencidos)}
            sub={vencidos > 0 ? `${formatCurrency(Number(agora?.a_receber_vencido ?? 0))} a receber · ${formatCurrency(Number(agora?.a_pagar_vencido ?? 0))} a pagar` : 'nada vencido'} />
          <CardAgora icone={Package} titulo="Atenção no estoque" tom="roxo" carregando={!ok} href="/intro/estoque" destaque={atencaoEstoque > 0}
            valor={atencaoEstoque}
            sub={atencaoEstoque > 0 ? `${agora?.lotes_vencidos ?? 0} vencido(s) · ${agora?.lotes_vencendo ?? 0} vencendo · ${agora?.estoque_baixo ?? 0} baixo` : 'tudo em ordem'} />
        </div>
      </Secao>

      <Secao titulo="Resumo do período">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <CardResumo icone={TrendingUp} titulo="Vendas" tom="verde" carregando={!ok}
            valor={formatCurrency(calc?.vendasA ?? 0)} atual={calc?.vendasA} anterior={calc?.vendasP} anteriorTxt={formatCurrency(calc?.vendasP ?? 0)} serie={calc?.serieVendas}
            sub="vendas concluídas" dica="Soma das vendas concluídas no período (inclui fiado, que ainda não foi recebido)" />
          <CardResumo icone={Hash} titulo="Nº de vendas" tom="azul" carregando={!ok}
            valor={String(calc?.qtdA ?? 0)} atual={calc?.qtdA} anterior={calc?.qtdP} anteriorTxt={String(calc?.qtdP ?? 0)} serie={calc?.serieQtd} sub="vendas concluídas" dica="Quantidade de vendas concluídas no período" />
          <CardResumo icone={CalendarClock} titulo="Ticket médio" tom="verde" carregando={!ok}
            valor={formatCurrency(calc?.ticketA ?? 0)} atual={calc?.ticketA} anterior={calc?.ticketP} anteriorTxt={formatCurrency(calc?.ticketP ?? 0)} serie={calc?.serieTicket}
            sub="vendas ÷ nº de vendas" dica="Fórmula: total vendido ÷ número de vendas" />
          <CardResumo icone={CheckCircle} titulo="Entradas recebidas" tom="verde" carregando={!ok}
            valor={formatCurrency(calc?.entA ?? 0)} atual={calc?.entA} anterior={calc?.entP} anteriorTxt={formatCurrency(calc?.entP ?? 0)} serie={calc?.serieEnt}
            sub="venda fiado só entra quando recebida" dica="Vendas recebidas na hora + contas recebidas" />
          <CardResumo icone={Receipt} titulo="Saídas pagas" tom="vermelho" inverso carregando={!ok}
            valor={formatCurrency(calc?.saiA ?? 0)} atual={calc?.saiA} anterior={calc?.saiP} anteriorTxt={formatCurrency(calc?.saiP ?? 0)} serie={calc?.serieSai}
            sub="contas pagas no período" dica="Contas a pagar baixadas no período (fornecedores, acertos e despesas). Aumento é desfavorável." />
          <CardResumo icone={Scale} titulo="Resultado" tom={(calc ? calc.entA - calc.saiA : 0) >= 0 ? 'verde' : 'vermelho'} carregando={!ok}
            valor={formatCurrency(calc ? calc.entA - calc.saiA : 0)} atual={calc ? calc.entA - calc.saiA : undefined} anterior={calc ? calc.entP - calc.saiP : undefined} anteriorTxt={formatCurrency(calc ? calc.entP - calc.saiP : 0)}
            serie={calc?.serieRes} sub="entradas − saídas" dica="Fórmula: entradas recebidas − saídas pagas no período" />
        </div>
      </Secao>

      <Secao titulo="DRE gerencial" ancora="dre">
        <DreIntro atual={per.atual} anterior={per.anterior} vendasA={calc?.vendasA ?? 0} vendasP={calc?.vendasP ?? 0} aguardando={!ok} moeda={formatCurrency}
          rotuloAtual={rotuloIntervalo(per.atual)} rotuloAnterior={rotuloIntervalo(per.anterior)} />
      </Secao>

      <Secao titulo="Análise">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <GraficoMovimento titulo="Movimento da loja" carregando={!ok}
              subtitulo="Vendas, entradas e saídas por dia. Dia sem lançamento = sem movimentação, mostrado como R$ 0,00. Vendas incluem fiado; entradas só o que foi recebido."
              series={[{ chave: 'vendas', nome: 'Vendas', cor: 'var(--nc-primary)' }, { chave: 'entradas', nome: 'Entradas', cor: 'var(--nc-info)' }, { chave: 'saidas', nome: 'Saídas', cor: 'var(--nc-danger)' }]}
              dados={dadosGrafico} formato={formatCurrency} nomeCsv={`movimento-loja-${per.atual.ini}_${per.atual.fim}`}
              diaSelecionado={diaSel} onDia={setDiaSel} />
          </div>
          <Rosca titulo="Vendas por forma de pagamento" subtitulo="Período selecionado" carregando={!ok}
            itens={calc?.formas ?? []} formato={formatCurrency}
            centroValor={String(calc?.qtdA ?? 0)} centroRotulo="vendas" vazio="Nenhuma venda no período"
            itemSelecionado={formaSel} onItem={setFormaSel} />
        </div>
        <div className="mt-4 space-y-4">
          <TabelaDetalhe
            titulo="Vendas do período" carregando={!ok}
            subtitulo="Cada venda concluída. Clique em um dia do gráfico ou em uma forma de pagamento para filtrar."
            colunas={[
              { chave: 'numero', rotulo: 'Venda', tipo: 'numero' },
              { chave: 'data', rotulo: 'Data e hora' },
              { chave: 'cliente', rotulo: 'Cliente' },
              { chave: 'formas', rotulo: 'Pagamento' },
              { chave: 'total', rotulo: 'Total', tipo: 'moeda' },
            ]}
            linhas={vendasTabela} moeda={formatCurrency} nomeCsv={`vendas-${per.atual.ini}_${per.atual.fim}`}
            ordemInicial={{ chave: 'data', dir: 'desc' }} vazio="Nenhuma venda no período"
            filtroAtivo={filtroTxt || null} onLimparFiltro={() => { setDiaSel(null); setFormaSel(null) }} />
          <TabelaDetalhe
            titulo="Movimentação financeira" carregando={!ok}
            subtitulo="Entradas e saídas do período (vendas recebidas, contas recebidas e contas pagas). Venda fiado só aparece quando recebida."
            colunas={[
              { chave: 'data', rotulo: 'Data', tipo: 'data' },
              { chave: 'tipo', rotulo: 'Tipo' },
              { chave: 'historico', rotulo: 'Histórico' },
              { chave: 'pessoa', rotulo: 'Cliente / Fornecedor' },
              { chave: 'entrada', rotulo: 'Entrada', tipo: 'moeda' },
              { chave: 'saida', rotulo: 'Saída', tipo: 'moeda' },
            ]}
            linhas={movTabela} moeda={formatCurrency} nomeCsv={`movimentacao-${per.atual.ini}_${per.atual.fim}`}
            ordemInicial={{ chave: 'data', dir: 'desc' }} vazio="Nenhuma movimentação no período"
            filtroAtivo={diaSel ? `dia ${diaSel.split('-').reverse().join('/')}` : null} onLimparFiltro={() => setDiaSel(null)} />
          <div className="flex flex-wrap gap-4 text-xs">
            <Link href="/intro/relatorios" className="text-[var(--nc-primary)] hover:underline">Abrir relatórios completos →</Link>
            <Link href="/intro/contas-receber" className="text-[var(--nc-primary)] hover:underline">Abrir contas a receber →</Link>
            <Link href="/intro/contas-pagar" className="text-[var(--nc-primary)] hover:underline">Abrir contas a pagar →</Link>
          </div>
        </div>
      </Secao>

      {semDados && (
        <Card><CardContent className="py-4">
          <p className="font-semibold text-gray-900 dark:text-white mb-3">Primeiros passos</p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { href: '/intro/fornecedores', label: '1. Cadastre fornecedores', icon: Building2 },
              { href: '/intro/produtos', label: '2. Cadastre produtos', icon: Package },
              { href: '/intro/entrada/nova', label: '3. Registre uma entrada', icon: Boxes },
              { href: '/intro/caixa', label: '4. Abra o caixa e venda', icon: ShoppingCart },
            ].map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className="flex items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2.5 text-sm hover:bg-emerald-50 dark:hover:bg-emerald-900/20">
                <Icon className="h-4 w-4 text-emerald-600 shrink-0" /><span>{label}</span>
              </Link>
            ))}
          </div>
          <Link href="/intro/configuracoes" className="mt-3 inline-flex items-center gap-1.5 text-sm text-emerald-700 hover:underline"><Settings className="h-4 w-4" />Preencha os dados da sua loja</Link>
        </CardContent></Card>
      )}

      {agora && calc && (
        <Secao titulo="Pendências e ranking">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card><CardContent className="py-4">
              <div className="flex items-center justify-between mb-3">
                <p className="font-semibold text-gray-900 dark:text-white">Consignado a acertar</p>
                <p className="font-bold text-emerald-700">{formatCurrency(totalConsignado)}</p>
              </div>
              {agora.consignado_a_acertar.length === 0 ? (
                <p className="text-sm text-gray-400">Nada pendente com fornecedores.</p>
              ) : (
                <div className="space-y-2">
                  {agora.consignado_a_acertar.map((c) => (
                    <div key={c.fornecedor_id} className="flex items-center justify-between text-sm">
                      <span className="text-gray-700 dark:text-gray-300">{c.nome}</span>
                      <span className="flex items-center gap-3">
                        <span className="font-semibold">{formatCurrency(Number(c.valor))}</span>
                        <Link href={`/intro/acertos/novo?fornecedor=${c.fornecedor_id}`} className="text-xs font-semibold text-emerald-700 hover:underline">Acertar</Link>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent></Card>

            <Card><CardContent className="py-4 space-y-3">
              <p className="font-semibold text-gray-900 dark:text-white">A pagar e a receber (7 dias)</p>
              <div className="space-y-2 text-sm">
                <Link href="/intro/contas-pagar" className="flex justify-between hover:underline"><span className="text-gray-600 dark:text-gray-400">A pagar em 7 dias</span><span className="font-semibold">{formatCurrency(Number(agora.a_pagar_7d))}</span></Link>
                <Link href="/intro/contas-receber" className="flex justify-between hover:underline"><span className="text-gray-600 dark:text-gray-400">A receber em 7 dias</span><span className="font-semibold">{formatCurrency(Number(agora.a_receber_7d))}</span></Link>
              </div>
              {atencaoEstoque > 0 && (
                <div className="space-y-2 text-sm pt-2 border-t border-gray-100 dark:border-gray-700">
                  {agora.lotes_vencidos > 0 && <Link href="/intro/estoque" className="flex items-center gap-2 text-red-700 hover:underline"><AlertTriangle className="h-4 w-4" />{agora.lotes_vencidos} lote(s) vencido(s)</Link>}
                  {agora.lotes_vencendo > 0 && <Link href="/intro/estoque" className="flex items-center gap-2 text-amber-700 hover:underline"><AlertTriangle className="h-4 w-4" />{agora.lotes_vencendo} lote(s) vencem em até {agora.dias_alerta} dias</Link>}
                  {agora.estoque_baixo > 0 && <Link href="/intro/estoque" className="flex items-center gap-2 text-yellow-700 hover:underline"><AlertTriangle className="h-4 w-4" />{agora.estoque_baixo} produto(s) com estoque baixo</Link>}
                </div>
              )}
            </CardContent></Card>

            <Card><CardContent className="py-4">
              <p className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2"><Wallet className="h-4 w-4 text-gray-400" />Mais vendidos do período</p>
              {calc.produtos.length === 0 ? (
                <p className="text-sm text-gray-400">Ainda não há vendas neste período.</p>
              ) : (
                <div className="space-y-2">
                  {calc.produtos.map((p, i) => (
                    <div key={p.produto} className="flex items-center justify-between gap-2 text-sm">
                      <span className="text-gray-700 dark:text-gray-300 truncate">{i + 1}. {p.produto}</span>
                      <span className="text-gray-500 shrink-0">{p.quantidade} un. · <span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(p.total)}</span></span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent></Card>
          </div>
        </Secao>
      )}
      </>)}
    </div>
  )
}
