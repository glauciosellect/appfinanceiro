'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import {
  AlertTriangle, TrendingUp, TrendingDown, Clock, Wallet, ArrowRight, CheckCircle,
  Package, Scale, Hash, Receipt, CalendarClock,
} from 'lucide-react'
import { CardAgora, CardResumo, DashTitulo, EstadoPainel, GraficoMovimento, Rosca, Secao, TabelaDetalhe, Esqueleto, CORES_CATEGORIA } from '@/components/dashboard/padrao'
import { DrePro } from '@/components/dashboard/dre'
import { montarDrePro } from '@/lib/dashboard/dre'
import { cmvDoIntervalo } from '@/lib/dashboard/cmv'
import { usePlan } from '@/lib/hooks/use-plan'
import { usePeriodoUrl } from '@/lib/dashboard/use-periodo'
import {
  baixarCsvTabela, calcularPeriodo, dentro, diasDoIntervalo, fmtDataCurta, paraISO,
  rotuloIntervalo, somarDias, somarPorDia, type Intervalo,
} from '@/lib/dashboard/periodo'

// Dashboard Padrão NuSystem aplicado ao SyncroMoney (versões PRO e PREMIUM).
// Todos os números vêm das tabelas do app; nada é estimado.


interface ParcelaReceber { valor: number; valor_recebido: number | null; status: string; data_vencimento: string; data_recebimento: string | null; contas_receber: { descricao: string | null; clientes: { nome: string } | null } | null }
interface ParcelaPagar { valor: number; valor_pago: number | null; status: string; data_vencimento: string; data_pagamento: string | null; contas_pagar: { descricao: string | null; categorias: { nome: string } | null; fornecedores: { nome: string } | null } | null }
interface Tx { type: string; amount: number; date: string; description: string | null; category: string | null; data_competencia?: string | null }
interface ContaComp { valor_total: number; data_competencia: string | null; created_at: string; categorias?: { nome: string } | null }
interface ContaSaldo { id: string; nome_apelido: string; saldo_atual: number; tipo_conta: string }
interface ProximoVencimento { descricao: string; cliente_fornecedor: string; valor: number; data: string; tipo: 'receber' | 'pagar' }
interface Evento { data: string; valor: number; categoria?: string; descricao?: string; pessoa?: string }

interface Dados {
  precs: ParcelaReceber[]
  ppags: ParcelaPagar[]
  txs: Tx[]
  contas: ContaSaldo[]
  proximos: ProximoVencimento[]
  crComp: ContaComp[]
  cpComp: ContaComp[]
}

export default function DashboardPage() {
  const [userId, setUserId] = useState('')
  const [loading, setLoading] = useState(true)
  const [periodo, setPeriodo] = usePeriodoUrl()
  const [erro, setErro] = useState<{ tipo: 'erro' | 'negado'; msg?: string } | null>(null)
  const [dados, setDados] = useState<Dados | null>(null)
  const [diaSel, setDiaSel] = useState<string | null>(null)
  const [catSel, setCatSel] = useState<string | null>(null)
  const [atualizadoEm, setAtualizadoEm] = useState<Date | null>(null)
  const [estoque, setEstoque] = useState<{ totalProdutos: number; abaixoMinimo: number; valorTotal: number } | null>(null)

  const per = useMemo(() => calcularPeriodo(periodo), [periodo])
  const { isPremium } = usePlan()
  const [cmv, setCmv] = useState<{ a: number; p: number } | null>(null)
  useEffect(() => {
    if (!isPremium) return
    let vivo = true
    Promise.all([cmvDoIntervalo(per.atual), cmvDoIntervalo(per.anterior)])
      .then(([a, p]) => { if (vivo) setCmv(a.total > 0 || p.total > 0 ? { a: a.total, p: p.total } : null) })
      .catch(() => { if (vivo) setCmv(null) })
    return () => { vivo = false }
  }, [isPremium, per])

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
      if (data.user) setUserId(data.user.id)
      else { setErro({ tipo: 'negado' }); setLoading(false) }
    }).catch(() => { setErro({ tipo: 'erro', msg: 'Não foi possível verificar sua sessão.' }); setLoading(false) })
    fetch('/api/estoque').then(r => r.json()).then(({ produtos }) => {
      if (!produtos) return
      const total = produtos.reduce((s: number, p: { estoque: number; estoque_minimo: number; preco_custo: number }) => s + p.estoque * p.preco_custo, 0)
      const abaixo = produtos.filter((p: { estoque: number; estoque_minimo: number }) => p.estoque <= p.estoque_minimo).length
      setEstoque({ totalProdutos: produtos.length, abaixoMinimo: abaixo, valorTotal: total })
    }).catch(() => {})
  }, [])

  const fetchDados = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    const supabase = createClient()
    const em7dias = paraISO(new Date(Date.now() + 7 * 86_400_000))

    const [rReceber, rPagar, rContas, rTx, rProxReceber, rProxPagar, rCrComp, rCpComp] = await Promise.all([
      supabase.from('parcelas_receber').select('valor,valor_recebido,status,data_vencimento,data_recebimento,contas_receber(descricao,clientes(nome))').eq('user_id', userId),
      supabase.from('parcelas_pagar').select('valor,valor_pago,status,data_vencimento,data_pagamento,contas_pagar(descricao,categorias(nome),fornecedores(nome))').eq('user_id', userId),
      supabase.from('contas_correntes').select('id,nome_apelido,saldo_atual,tipo_conta').eq('user_id', userId).eq('ativo', true),
      supabase.from('transactions').select('type,amount,date,description,category,data_competencia').eq('user_id', userId).gte('date', per.anterior.ini).lte('date', per.atual.fim),
      supabase.from('parcelas_receber').select('valor,data_vencimento,conta_receber_id,contas_receber(descricao,clientes(nome))').eq('user_id', userId).in('status', ['aberto', 'atrasado']).lte('data_vencimento', em7dias).order('data_vencimento').limit(5),
      supabase.from('parcelas_pagar').select('valor,data_vencimento,conta_pagar_id,contas_pagar(descricao,fornecedores(nome))').eq('user_id', userId).in('status', ['aberto', 'atrasado']).lte('data_vencimento', em7dias).order('data_vencimento').limit(5),
      supabase.from('contas_receber').select('valor_total,data_competencia,created_at').eq('user_id', userId).is('deleted_at', null).neq('status', 'cancelado').limit(5000),
      supabase.from('contas_pagar').select('valor_total,data_competencia,created_at,categorias(nome)').eq('user_id', userId).is('deleted_at', null).neq('status', 'cancelado').limit(5000),
    ])

    const falha = [rReceber, rPagar, rContas, rTx, rProxReceber, rProxPagar, rCrComp, rCpComp].find((r) => r.error)
    if (falha?.error) {
      const e = falha.error as { code?: string; message?: string }
      const negado = e.code === '42501' || e.code === 'PGRST301' || /jwt|permission denied/i.test(e.message ?? '')
      setErro(negado ? { tipo: 'negado' } : { tipo: 'erro', msg: 'O servidor não respondeu como esperado. Tente novamente em instantes.' })
      setLoading(false)
      return
    }
    setErro(null)

    const proximos: ProximoVencimento[] = [
      ...(rProxReceber.data ?? []).map((p: Record<string, unknown>) => {
        const cr = p.contas_receber as Record<string, unknown> | null
        const cl = cr?.clientes as Record<string, unknown> | null
        return { descricao: (cr?.descricao as string) ?? '—', cliente_fornecedor: (cl?.nome as string) ?? '—', valor: p.valor as number, data: p.data_vencimento as string, tipo: 'receber' as const }
      }),
      ...(rProxPagar.data ?? []).map((p: Record<string, unknown>) => {
        const cp = p.contas_pagar as Record<string, unknown> | null
        const fn = cp?.fornecedores as Record<string, unknown> | null
        return { descricao: (cp?.descricao as string) ?? '—', cliente_fornecedor: (fn?.nome as string) ?? '—', valor: p.valor as number, data: p.data_vencimento as string, tipo: 'pagar' as const }
      }),
    ].sort((a, b) => a.data.localeCompare(b.data)).slice(0, 6)

    setDados({
      precs: (rReceber.data ?? []) as unknown as ParcelaReceber[],
      ppags: (rPagar.data ?? []) as unknown as ParcelaPagar[],
      txs: (rTx.data ?? []) as Tx[],
      contas: (rContas.data ?? []) as ContaSaldo[],
      proximos,
      crComp: (rCrComp.data ?? []) as unknown as ContaComp[],
      cpComp: (rCpComp.data ?? []) as unknown as ContaComp[],
    })
    setAtualizadoEm(new Date())
    setLoading(false)
  }, [userId, per.anterior.ini, per.atual.fim])

  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga de dados ao mudar o período
  useEffect(() => { fetchDados() }, [fetchDados])

  // ── Derivados (tudo calculado a partir das linhas reais) ────────────
  const calc = useMemo(() => {
    if (!dados) return null
    const entradas: Evento[] = [
      ...dados.precs.filter(p => p.status === 'recebido').map(p => ({ data: (p.data_recebimento ?? p.data_vencimento).slice(0, 10), valor: p.valor_recebido ?? p.valor, descricao: p.contas_receber?.descricao ?? 'Recebimento', pessoa: p.contas_receber?.clientes?.nome ?? '' })),
      ...dados.txs.filter(t => t.type === 'income').map(t => ({ data: t.date.slice(0, 10), valor: t.amount, descricao: t.description || 'Receita lançada', pessoa: '', categoria: t.category || 'Lançamentos avulsos' })),
    ]
    const saidas: Evento[] = [
      ...dados.ppags.filter(p => p.status === 'pago').map(p => ({
        data: (p.data_pagamento ?? p.data_vencimento).slice(0, 10), valor: p.valor_pago ?? p.valor,
        categoria: p.contas_pagar?.categorias?.nome || 'Outros',
        descricao: p.contas_pagar?.descricao ?? 'Pagamento', pessoa: p.contas_pagar?.fornecedores?.nome ?? '',
      })),
      ...dados.txs.filter(t => t.type === 'expense').map(t => ({ data: t.date.slice(0, 10), valor: t.amount, categoria: t.category || 'Lançamentos avulsos', descricao: t.description || 'Despesa lançada', pessoa: '' })),
    ]
    const soma = (ev: Evento[], i: Intervalo) => ev.filter(e => dentro(e.data, i)).reduce((s, e) => s + e.valor, 0)
    const qtd = (ev: Evento[], i: Intervalo) => ev.filter(e => dentro(e.data, i)).length

    const dias = diasDoIntervalo(per.atual)
    const serieEnt = somarPorDia(entradas.map(e => ({ data: e.data, valor: e.valor })), dias)
    const serieSai = somarPorDia(saidas.map(e => ({ data: e.data, valor: e.valor })), dias)
    const serieQtdEnt = somarPorDia(entradas.map(e => ({ data: e.data, valor: 1 })), dias)
    const serieQtdSai = somarPorDia(saidas.map(e => ({ data: e.data, valor: 1 })), dias)

    const recA = soma(entradas, per.atual), recP = soma(entradas, per.anterior)
    const pagA = soma(saidas, per.atual), pagP = soma(saidas, per.anterior)
    const nRecA = qtd(entradas, per.atual), nRecP = qtd(entradas, per.anterior)
    const nPagA = qtd(saidas, per.atual), nPagP = qtd(saidas, per.anterior)

    const catMap: Record<string, number> = {}
    for (const e of saidas.filter(e => dentro(e.data, per.atual))) catMap[e.categoria ?? 'Outros'] = (catMap[e.categoria ?? 'Outros'] ?? 0) + e.valor
    const categorias = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 6)
      .map(([nome, valor], i) => ({ nome, valor, cor: CORES_CATEGORIA[i % CORES_CATEGORIA.length] }))

    const abertoRec = dados.precs.filter(p => p.status === 'aberto')
    const atrasRec = dados.precs.filter(p => p.status === 'atrasado')
    const abertoPag = dados.ppags.filter(p => p.status === 'aberto')
    const atrasPag = dados.ppags.filter(p => p.status === 'atrasado')
    const v = (l: { valor: number }[]) => l.reduce((s, p) => s + p.valor, 0)

    const linhas = [
      ...entradas.filter(e => dentro(e.data, per.atual)).map(e => ({ data: e.data, tipo: 'Entrada', descricao: e.descricao ?? '', pessoa: e.pessoa ?? '', categoria: e.categoria ?? '—', valor: e.valor })),
      ...saidas.filter(e => dentro(e.data, per.atual)).map(e => ({ data: e.data, tipo: 'Saída', descricao: e.descricao ?? '', pessoa: e.pessoa ?? '', categoria: e.categoria ?? 'Outros', valor: e.valor })),
    ]

    const saidasA = saidas.filter(e => dentro(e.data, per.atual)).map(e => ({ categoria: e.categoria ?? 'Outros', valor: e.valor }))
    const saidasP = saidas.filter(e => dentro(e.data, per.anterior)).map(e => ({ categoria: e.categoria ?? 'Outros', valor: e.valor }))

    // Competência: data_competencia (ou a data de criação, para lançamentos antigos), valor cheio da conta, sem esperar o pagamento
    const dataComp = (c: { data_competencia?: string | null; created_at: string }) => (c.data_competencia ?? c.created_at).slice(0, 10)
    const recComp = [
      ...dados.crComp.map(c => ({ data: dataComp(c), valor: c.valor_total })),
      ...dados.txs.filter(t => t.type === 'income').map(t => ({ data: (t.data_competencia ?? t.date).slice(0, 10), valor: t.amount })),
    ]
    const saiComp = [
      ...dados.cpComp.map(c => ({ data: dataComp(c), valor: c.valor_total, categoria: c.categorias?.nome || 'Outros' })),
      ...dados.txs.filter(t => t.type === 'expense').map(t => ({ data: (t.data_competencia ?? t.date).slice(0, 10), valor: t.amount, categoria: t.category || 'Lançamentos avulsos' })),
    ]
    const compPer = (i: Intervalo) => ({
      receita: recComp.filter(e => dentro(e.data, i)).reduce((s, e) => s + e.valor, 0),
      saidas: saiComp.filter(e => dentro(e.data, i)).map(e => ({ categoria: e.categoria, valor: e.valor })),
    })
    const compA = compPer(per.atual), compP = compPer(per.anterior)

    return {
      saidasA, saidasP, compA, compP,
      linhas,
      recA, recP, pagA, pagP, nRecA, nRecP, nPagA, nPagP,
      resA: recA - pagA, resP: recP - pagP,
      ticketA: nRecA ? recA / nRecA : 0, ticketP: nRecP ? recP / nRecP : 0,
      serieEnt, serieSai, serieQtdEnt, serieQtdSai,
      serieRes: serieEnt.map((x, i) => x - serieSai[i]),
      serieTicket: serieEnt.map((x, i) => (serieQtdEnt[i] ? x / serieQtdEnt[i] : 0)),
      dias, categorias,
      receberAberto: v(abertoRec), qtdReceberAberto: abertoRec.length,
      pagarAberto: v(abertoPag), qtdPagarAberto: abertoPag.length,
      atrasadoReceber: v(atrasRec), atrasadoPagar: v(atrasPag),
      qtdAtrasados: atrasRec.length + atrasPag.length,
      saldoContas: dados.contas.reduce((s, c) => s + c.saldo_atual, 0),
    }
  }, [dados, per])

  const subtitulo = `Resultados financeiros · ${rotuloIntervalo(per.atual)} · comparado a ${rotuloIntervalo(per.anterior)}`

  function exportarResumo() {
    if (!calc) return
    baixarCsvTabela(`resumo-financeiro-${per.atual.ini}_${per.atual.fim}`,
      ['Indicador', `Período atual (${per.atual.ini} a ${per.atual.fim})`, `Período anterior (${per.anterior.ini} a ${per.anterior.fim})`],
      [
        ['Recebido (R$)', calc.recA, calc.recP],
        ['Pago (R$)', calc.pagA, calc.pagP],
        ['Resultado (R$)', calc.resA, calc.resP],
        ['Nº de recebimentos', calc.nRecA, calc.nRecP],
        ['Nº de pagamentos', calc.nPagA, calc.nPagP],
        ['Ticket médio recebido (R$)', calc.ticketA, calc.ticketP],
      ])
  }

  const linhasTabela = useMemo(() => (calc?.linhas ?? []).filter(l => (!diaSel || l.data === diaSel) && (!catSel || (l.tipo === 'Saída' && l.categoria === catSel))), [calc, diaSel, catSel])
  const filtroTxt = [diaSel && `dia ${diaSel.split('-').reverse().join('/')}`, catSel && `categoria ${catSel}`].filter(Boolean).join(' · ')
  const dadosGrafico = calc ? calc.dias.map((d, i) => ({ data: d, rotulo: fmtDataCurta(d), entradas: calc.serieEnt[i], saidas: calc.serieSai[i] })) : []
  const ok = !loading && !!calc
  const Skeleton = Esqueleto
  const proximosVencimentos = dados?.proximos ?? []
  const contasSaldo = dados?.contas ?? []
  const [hojeISO, em7ISO] = useMemo(() => { const h = paraISO(new Date()); return [h, somarDias(h, 7)] }, [])
  const resumo = {
    totalReceberAtrasado: calc?.atrasadoReceber ?? 0,
    totalPagarAtrasado: calc?.atrasadoPagar ?? 0,
    qtdAlertasReceber: dados?.precs.filter(p => p.status === 'aberto' && p.data_vencimento >= hojeISO && p.data_vencimento <= em7ISO).length ?? 0,
    qtdAlertasPagar: dados?.ppags.filter(p => p.status === 'aberto' && p.data_vencimento >= hojeISO && p.data_vencimento <= em7ISO).length ?? 0,
  }
  const totalAlertas = resumo.qtdAlertasReceber + resumo.qtdAlertasPagar + (resumo.totalReceberAtrasado > 0 ? 1 : 0) + (resumo.totalPagarAtrasado > 0 ? 1 : 0)

  return (
    <div className="nc-fonte nc-fundo space-y-8 max-w-7xl mx-auto">
      <DashTitulo
        subtitulo={subtitulo} periodo={periodo} onPeriodo={(p) => { setDiaSel(null); setCatSel(null); setPeriodo(p) }}
        atualizadoEm={atualizadoEm} onAtualizar={fetchDados} atualizando={loading} onExportar={exportarResumo} exportarDesabilitado={!calc || !!erro}
      />

      {erro ? (<EstadoPainel tipo={erro.tipo} mensagem={erro.msg} onTentar={fetchDados} />) : (<>
      <Secao titulo="Agora">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <CardAgora icone={TrendingUp} titulo="A receber em aberto" tom="verde" href="/contas-receber" carregando={!ok}
            valor={formatCurrency(calc?.receberAberto ?? 0)} sub={`${calc?.qtdReceberAberto ?? 0} parcela(s) — clique para ver`} />
          <CardAgora icone={TrendingDown} titulo="A pagar em aberto" tom="vermelho" href="/contas-pagar" carregando={!ok}
            valor={formatCurrency(calc?.pagarAberto ?? 0)} sub={`${calc?.qtdPagarAberto ?? 0} parcela(s) — clique para ver`} />
          <CardAgora icone={AlertTriangle} titulo="Em atraso" tom="ambar" carregando={!ok} destaque={(calc?.qtdAtrasados ?? 0) > 0}
            href={(calc?.atrasadoPagar ?? 0) > 0 && !(calc?.atrasadoReceber) ? '/contas-pagar?status=atrasado' : '/contas-receber?status=atrasado'}
            valor={calc?.qtdAtrasados ?? 0}
            sub={(calc?.qtdAtrasados ?? 0) > 0 ? `${formatCurrency(calc?.atrasadoReceber ?? 0)} a receber · ${formatCurrency(calc?.atrasadoPagar ?? 0)} a pagar` : 'nenhuma parcela em atraso'} />
          <CardAgora icone={Wallet} titulo="Saldo em contas" tom="verde" href="/contas-correntes" carregando={!ok}
            valor={formatCurrency(calc?.saldoContas ?? 0)} sub={`${dados?.contas.length ?? 0} conta(s) ativa(s)`} />
        </div>
      </Secao>

      <Secao titulo="Resumo do período">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <CardResumo icone={CheckCircle} titulo="Recebido" tom="verde" carregando={!ok}
            valor={formatCurrency(calc?.recA ?? 0)} atual={calc?.recA} anterior={calc?.recP} anteriorTxt={formatCurrency(calc?.recP ?? 0)} serie={calc?.serieEnt}
            sub="entrou no período" dica="Parcelas a receber baixadas no período + lançamentos de receita" />
          <CardResumo icone={Receipt} titulo="Pago" tom="vermelho" inverso carregando={!ok}
            valor={formatCurrency(calc?.pagA ?? 0)} atual={calc?.pagA} anterior={calc?.pagP} anteriorTxt={formatCurrency(calc?.pagP ?? 0)} serie={calc?.serieSai}
            sub="saiu no período" dica="Parcelas a pagar baixadas no período + lançamentos de despesa. Aumento é desfavorável." />
          <CardResumo icone={Scale} titulo="Resultado" tom={(calc?.resA ?? 0) >= 0 ? 'verde' : 'vermelho'} carregando={!ok}
            valor={formatCurrency(calc?.resA ?? 0)} atual={calc?.resA} anterior={calc?.resP} anteriorTxt={formatCurrency(calc?.resP ?? 0)} serie={calc?.serieRes}
            sub="recebido − pago" dica="Fórmula: recebido − pago no período" />
          <CardResumo icone={Hash} titulo="Recebimentos" tom="azul" carregando={!ok}
            valor={String(calc?.nRecA ?? 0)} atual={calc?.nRecA} anterior={calc?.nRecP} anteriorTxt={String(calc?.nRecP ?? 0)} serie={calc?.serieQtdEnt}
            sub="lançamentos recebidos" dica="Quantidade de parcelas recebidas + receitas lançadas no período" />
          <CardResumo icone={Hash} titulo="Pagamentos" tom="roxo" inverso carregando={!ok}
            valor={String(calc?.nPagA ?? 0)} atual={calc?.nPagA} anterior={calc?.nPagP} anteriorTxt={String(calc?.nPagP ?? 0)} serie={calc?.serieQtdSai}
            sub="lançamentos pagos" dica="Quantidade de parcelas pagas + despesas lançadas no período" />
          <CardResumo icone={CalendarClock} titulo="Ticket médio recebido" tom="verde" carregando={!ok}
            valor={formatCurrency(calc?.ticketA ?? 0)} atual={calc?.ticketA} anterior={calc?.ticketP} anteriorTxt={formatCurrency(calc?.ticketP ?? 0)} serie={calc?.serieTicket}
            sub="recebido ÷ nº de recebimentos" dica="Fórmula: recebido ÷ número de recebimentos no período" />
        </div>
      </Secao>

      <Secao titulo="DRE gerencial" ancora="dre">
        {userId && (
          <DrePro userId={userId} carregando={!ok} erro={null} cmv={isPremium ? cmv : null}
            receitaA={calc?.recA ?? 0} receitaP={calc?.recP ?? 0} saidasA={calc?.saidasA ?? []} saidasP={calc?.saidasP ?? []}
            compA={calc?.compA} compP={calc?.compP}
            montar={montarDrePro} moeda={formatCurrency}
            rotuloAtual={rotuloIntervalo(per.atual)} rotuloAnterior={rotuloIntervalo(per.anterior)} nomeCsv={`dre-gerencial-${per.atual.ini}_${per.atual.fim}`} />
        )}
      </Secao>

      <Secao titulo="Análise">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <GraficoMovimento
              titulo="Movimento financeiro" carregando={!ok}
              subtitulo="Entradas e saídas por dia. Dia sem lançamento = sem movimentação, mostrado como R$ 0,00."
              series={[{ chave: 'entradas', nome: 'Entradas', cor: 'var(--nc-primary)' }, { chave: 'saidas', nome: 'Saídas', cor: 'var(--nc-danger)' }]}
              dados={dadosGrafico} formato={formatCurrency} nomeCsv={`movimento-${per.atual.ini}_${per.atual.fim}`}
              diaSelecionado={diaSel} onDia={setDiaSel} />
          </div>
          <Rosca
            titulo="Despesas por categoria" subtitulo="Pagamentos do período" carregando={!ok}
            itens={calc?.categorias ?? []} formato={formatCurrency}
            centroValor={formatCurrency(calc?.pagA ?? 0)} centroRotulo="pago no período" vazio="Nenhuma despesa paga no período"
            itemSelecionado={catSel} onItem={setCatSel} />
        </div>
        <div className="mt-4">
          <TabelaDetalhe
            titulo="Lançamentos do período" carregando={!ok}
            subtitulo="Entradas e saídas do período selecionado, no mesmo critério dos cards e gráficos. Clique em um dia do gráfico ou em uma categoria para filtrar."
            colunas={[
              { chave: 'data', rotulo: 'Data', tipo: 'data' },
              { chave: 'tipo', rotulo: 'Tipo' },
              { chave: 'descricao', rotulo: 'Descrição' },
              { chave: 'pessoa', rotulo: 'Cliente / Fornecedor' },
              { chave: 'categoria', rotulo: 'Categoria' },
              { chave: 'valor', rotulo: 'Valor', tipo: 'moeda' },
            ]}
            linhas={linhasTabela} moeda={formatCurrency} nomeCsv={`lancamentos-${per.atual.ini}_${per.atual.fim}`}
            ordemInicial={{ chave: 'data', dir: 'desc' }}
            filtroAtivo={filtroTxt || null} onLimparFiltro={() => { setDiaSel(null); setCatSel(null) }} />
          <div className="mt-2 flex flex-wrap gap-4 text-xs">
            <Link href="/contas-receber" className="text-[var(--nc-primary)] hover:underline">Abrir contas a receber →</Link>
            <Link href="/contas-pagar" className="text-[var(--nc-primary)] hover:underline">Abrir contas a pagar →</Link>
            <Link href="/transactions" className="text-[var(--nc-primary)] hover:underline">Abrir lançamentos →</Link>
          </div>
        </div>
      </Secao>

      {/* ── Estoque ── */}
      {estoque !== null && (
        <Link href={estoque.abaixoMinimo > 0 ? '/estoque?filtro=baixo' : '/estoque'} title={estoque.abaixoMinimo > 0 ? 'Ver só os produtos abaixo do mínimo' : undefined}>
          <Card className="hover:shadow-md transition-shadow cursor-pointer border-l-4 border-l-purple-500">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-purple-50 rounded-xl shrink-0"><Package className="h-5 w-5 text-purple-600" /></div>
                  <div>
                    <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide">Estoque</p>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{estoque.totalProdutos} produto(s) — {formatCurrency(estoque.valorTotal)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  {estoque.abaixoMinimo > 0 && (
                    <p className="text-xs text-yellow-600 font-medium flex items-center gap-1">
                      <AlertTriangle className="h-3.5 w-3.5" />{estoque.abaixoMinimo} abaixo do mínimo
                    </p>
                  )}
                  <ArrowRight className="h-4 w-4 text-gray-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      )}

      <Secao titulo="Vencimentos e contas">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Próximos vencimentos */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-500" />
                Próximos Vencimentos (7 dias)
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-4 space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-12" />)}</div>
            ) : proximosVencimentos.length === 0 ? (
              <div className="py-10 text-center">
                <CheckCircle className="h-10 w-10 text-green-400 mx-auto mb-2" />
                <p className="text-sm text-gray-400">Nenhum vencimento nos próximos 7 dias</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50 dark:divide-gray-800">
                {proximosVencimentos.map((v, i) => {
                  const dataFmt = new Date(v.data + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
                  const isHoje = v.data === new Date().toISOString().split('T')[0]
                  const isAtrasado = v.data < new Date().toISOString().split('T')[0]
                  return (
                    <div key={i} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-2 h-2 rounded-full shrink-0 ${v.tipo === 'receber' ? 'bg-green-500' : 'bg-red-500'}`} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{v.descricao}</p>
                          <p className="text-xs text-gray-400 truncate">{v.cliente_fornecedor}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0 ml-3">
                        <p className={`text-sm font-bold ${v.tipo === 'receber' ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(v.valor)}
                        </p>
                        <p className={`text-xs font-medium ${isAtrasado ? 'text-red-500' : isHoje ? 'text-amber-600' : 'text-gray-400'}`}>
                          {isAtrasado ? 'Atrasado' : isHoje ? 'Hoje' : dataFmt}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Saldo por conta + alertas */}
        <div className="space-y-4">
          {/* Saldo por conta */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Saldo por Conta</CardTitle>
                <Link href="/contas-correntes" className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                  Ver todas <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-4 space-y-2">{[1,2].map(i => <Skeleton key={i} className="h-10" />)}</div>
              ) : contasSaldo.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">Nenhuma conta cadastrada</p>
              ) : (
                <div className="divide-y divide-gray-50 dark:divide-gray-800">
                  {contasSaldo.map((c) => (
                    <div key={c.id} className="flex items-center justify-between px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center">
                          <Wallet className="h-4 w-4 text-indigo-500" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{c.nome_apelido}</p>
                          <p className="text-xs text-gray-400 capitalize">{c.tipo_conta}</p>
                        </div>
                      </div>
                      <p className={`text-sm font-semibold ${c.saldo_atual >= 0 ? 'text-gray-900 dark:text-gray-100' : 'text-red-600'}`}>
                        {formatCurrency(c.saldo_atual)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Alertas */}
          {totalAlertas > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  Alertas e Pendências
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 pt-0">
                {resumo.totalReceberAtrasado > 0 && (
                  <Link href="/contas-receber?status=atrasado" className="flex items-center gap-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-xl hover:opacity-90 transition-opacity">
                    <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-red-700 dark:text-red-400">Recebimentos Atrasados</p>
                      <p className="text-xs text-red-500">{formatCurrency(resumo.totalReceberAtrasado)} em atraso</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-red-400 shrink-0" />
                  </Link>
                )}
                {resumo.totalPagarAtrasado > 0 && (
                  <Link href="/contas-pagar?status=atrasado" className="flex items-center gap-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-xl hover:opacity-90 transition-opacity">
                    <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-red-700 dark:text-red-400">Pagamentos Atrasados</p>
                      <p className="text-xs text-red-500">{formatCurrency(resumo.totalPagarAtrasado)} em atraso</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-red-400 shrink-0" />
                  </Link>
                )}
                {resumo.qtdAlertasReceber > 0 && (
                  <Link href="/contas-receber" className="flex items-center gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-xl hover:opacity-90 transition-opacity">
                    <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-amber-700 dark:text-amber-400">Recebimentos Próximos</p>
                      <p className="text-xs text-amber-500">{resumo.qtdAlertasReceber} parcela(s) em 7 dias</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-amber-400 shrink-0" />
                  </Link>
                )}
                {resumo.qtdAlertasPagar > 0 && (
                  <Link href="/contas-pagar" className="flex items-center gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-xl hover:opacity-90 transition-opacity">
                    <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-amber-700 dark:text-amber-400">Pagamentos Próximos</p>
                      <p className="text-xs text-amber-500">{resumo.qtdAlertasPagar} parcela(s) em 7 dias</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-amber-400 shrink-0" />
                  </Link>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
      </Secao>
      </>)}
    </div>
  )
}
