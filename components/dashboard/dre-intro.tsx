'use client'

// DRE gerencial do Intro: vendas, custo da mercadoria vendida (CMV) pelo custo dos lotes, despesas pagas.
// Carrega por conta própria (não atrasa o resto do dashboard) e mostra loading/erro/vazio sozinho.

import { useCallback, useEffect, useState } from 'react'
import { executarRelatorio, type LinhaRelatorio } from '@/lib/intro/relatorios'
import { DreGerencial } from '@/components/dashboard/dre'
import { montarDreIntro, type EntradaIntro } from '@/lib/dashboard/dre'
import { type Intervalo } from '@/lib/dashboard/periodo'
import { cmvDoIntervalo } from '@/lib/dashboard/cmv'

const soma = (l: LinhaRelatorio[], k: string, filtro?: (r: LinhaRelatorio) => boolean) =>
  l.filter((r) => !filtro || filtro(r)).reduce((s, r) => s + (Number(r[k]) || 0), 0)

async function entradaDoIntervalo(i: Intervalo, vendas: number): Promise<{ e: EntradaIntro; truncado: boolean }> {
  const [pagas, recebidas, cmv] = await Promise.all([
    executarRelatorio('contas_pagas', i.ini, i.fim),
    executarRelatorio('contas_recebidas', i.ini, i.fim),
    cmvDoIntervalo(i),
  ])
  if (pagas.erro) throw new Error(pagas.erro)
  if (recebidas.erro) throw new Error(recebidas.erro)
  return {
    truncado: cmv.truncado,
    e: {
      vendas,
      outrasReceitas: soma(recebidas.linhas, 'valor', (r) => r.origem === 'Lançamento manual'),
      cmv: cmv.total,
      despesas: soma(pagas.linhas, 'valor', (r) => r.origem === 'Lançamento manual'),
      comprasMercadoria: soma(pagas.linhas, 'valor', (r) => r.origem !== 'Lançamento manual'),
    },
  }
}

export function DreIntro({ atual, anterior, vendasA, vendasP, aguardando, moeda, rotuloAtual, rotuloAnterior }: {
  atual: Intervalo
  anterior: Intervalo
  vendasA: number
  vendasP: number
  /** true enquanto o dashboard ainda está carregando as vendas */
  aguardando: boolean
  moeda: (v: number) => string
  rotuloAtual: string
  rotuloAnterior: string
}) {
  const [estado, setEstado] = useState<{ a: EntradaIntro; p: EntradaIntro; truncado: boolean } | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(true)

  const carregar = useCallback(async () => {
    if (aguardando) return
    setCarregando(true)
    setErro(null)
    try {
      const [a, p] = await Promise.all([entradaDoIntervalo(atual, vendasA), entradaDoIntervalo(anterior, vendasP)])
      setEstado({ a: a.e, p: p.e, truncado: a.truncado || p.truncado })
    } catch {
      setErro('Não foi possível calcular o DRE agora. Tente novamente em instantes.')
    }
    setCarregando(false)
  }, [aguardando, atual, anterior, vendasA, vendasP])

  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga de dados ao mudar o período
  useEffect(() => { carregar() }, [carregar])

  const vazio: EntradaIntro = { vendas: 0, outrasReceitas: 0, cmv: 0, despesas: 0, comprasMercadoria: 0 }
  return (
    <div className="space-y-2">
      <DreGerencial carregando={carregando || aguardando} erro={erro} onTentar={carregar}
        aviso="Vendas e custo pela data da venda (fiado conta na venda); despesas pela data do pagamento."
        linhas={montarDreIntro(estado?.a ?? vazio, estado?.p ?? vazio)}
        moeda={moeda} rotuloAtual={rotuloAtual} rotuloAnterior={rotuloAnterior} nomeCsv={`dre-gerencial-loja-${atual.ini}_${atual.fim}`} />
      {estado?.truncado && (
        <p role="status" className="text-xs text-[var(--nc-warning)]">Volume muito grande de itens vendidos: o custo pode estar incompleto. Reduza o período.</p>
      )}
    </div>
  )
}
