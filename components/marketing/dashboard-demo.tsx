'use client'

import { useEffect, useRef, useState } from 'react'
import { MousePointerClick } from 'lucide-react'

// Demonstração interativa do dashboard. TODOS os números abaixo são FICTÍCIOS (exemplo).
interface Mes {
  mes: string
  receitas: number
  despesas: number
  categorias: { nome: string; valor: number }[]
}

const MESES: Mes[] = [
  { mes: 'Jul', receitas: 38200, despesas: 27400, categorias: [{ nome: 'Materiais', valor: 11800 }, { nome: 'Mão de obra', valor: 8900 }, { nome: 'Veículo e combustível', valor: 3100 }, { nome: 'Impostos', valor: 2300 }, { nome: 'Outros', valor: 1300 }] },
  { mes: 'Ago', receitas: 41500, despesas: 29800, categorias: [{ nome: 'Materiais', valor: 13200 }, { nome: 'Mão de obra', valor: 9400 }, { nome: 'Veículo e combustível', valor: 3300 }, { nome: 'Impostos', valor: 2500 }, { nome: 'Outros', valor: 1400 }] },
  { mes: 'Set', receitas: 36800, despesas: 31200, categorias: [{ nome: 'Materiais', valor: 14600 }, { nome: 'Mão de obra', valor: 9500 }, { nome: 'Veículo e combustível', valor: 3400 }, { nome: 'Impostos', valor: 2300 }, { nome: 'Outros', valor: 1400 }] },
  { mes: 'Out', receitas: 45900, despesas: 30100, categorias: [{ nome: 'Materiais', valor: 12900 }, { nome: 'Mão de obra', valor: 9800 }, { nome: 'Veículo e combustível', valor: 3200 }, { nome: 'Impostos', valor: 2800 }, { nome: 'Outros', valor: 1400 }] },
  { mes: 'Nov', receitas: 49300, despesas: 32600, categorias: [{ nome: 'Materiais', valor: 14100 }, { nome: 'Mão de obra', valor: 10200 }, { nome: 'Veículo e combustível', valor: 3500 }, { nome: 'Impostos', valor: 3000 }, { nome: 'Outros', valor: 1800 }] },
  { mes: 'Dez', receitas: 52700, despesas: 33900, categorias: [{ nome: 'Materiais', valor: 14800 }, { nome: 'Mão de obra', valor: 10600 }, { nome: 'Veículo e combustível', valor: 3600 }, { nome: 'Impostos', valor: 3200 }, { nome: 'Outros', valor: 1700 }] },
]

const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
const MAX = 60000

function useContagem(alvo: number, ativo: boolean) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!ativo) return
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    const ini = performance.now()
    const passo = (t: number) => {
      const p = reduzir ? 1 : Math.min(1, (t - ini) / 900)
      setV(Math.round(alvo * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(passo)
    }
    raf = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(raf)
  }, [alvo, ativo])
  return v
}

function Kpi({ titulo, valor, cor, ativo }: { titulo: string; valor: number; cor: string; ativo: boolean }) {
  const v = useContagem(valor, ativo)
  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">{titulo}</p>
      <p className={`mt-1 text-lg font-black tabular-nums sm:text-xl ${cor}`}>{brl(v)}</p>
    </div>
  )
}

export function DashboardDemo() {
  const [visivel, setVisivel] = useState(false)
  const [sel, setSel] = useState(5)
  const [manual, setManual] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = raiz.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisivel(true); io.disconnect() } }, { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Passeia pelos meses sozinho até a pessoa mexer.
  useEffect(() => {
    if (!visivel || manual) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setSel((s) => (s + 1) % MESES.length), 3200)
    return () => clearInterval(id)
  }, [visivel, manual])

  const m = MESES[sel]
  const saldo = m.receitas - m.despesas
  const totalCat = m.categorias.reduce((a, c) => a + c.valor, 0)
  const pontos = MESES.map((x, i) => `${(i / (MESES.length - 1)) * 100},${100 - ((x.receitas - x.despesas) / 25000) * 100}`).join(' ')

  return (
    <div ref={raiz} className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] shadow-2xl shadow-[#059669]/10">
      <div className="flex items-center gap-1.5 border-b border-[#E5E7EB] bg-white px-4 py-3">
        <span className="h-3 w-3 rounded-full bg-[#FF5F57]" /><span className="h-3 w-3 rounded-full bg-[#FEBC2E]" /><span className="h-3 w-3 rounded-full bg-[#28C840]" />
        <span className="ml-3 text-xs font-semibold text-[#6B7280]">Dashboard · exemplo com dados fictícios</span>
      </div>

      <div className="space-y-4 p-4 sm:p-6">
        <div className="grid grid-cols-3 gap-3">
          <Kpi titulo={`Receitas ${m.mes}`} valor={m.receitas} cor="text-[#059669]" ativo={visivel} />
          <Kpi titulo={`Despesas ${m.mes}`} valor={m.despesas} cor="text-[#DC2626]" ativo={visivel} />
          <Kpi titulo="Resultado" valor={saldo} cor="text-[#111827]" ativo={visivel} />
        </div>

        <div className="grid gap-4 lg:grid-cols-5">
          {/* Barras */}
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 lg:col-span-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-[#111827]">Receitas x despesas</p>
              <span className="flex items-center gap-1 text-[11px] text-[#6B7280]"><MousePointerClick className="h-3 w-3" /> Passe o mouse ou toque numa barra</span>
            </div>
            <div className="relative mt-4 flex h-48 items-end gap-2 sm:gap-4" role="group" aria-label="Receitas e despesas por mês (exemplo)">
              {MESES.map((x, i) => (
                <button
                  key={x.mes}
                  type="button"
                  onMouseEnter={() => { setManual(true); setSel(i) }}
                  onFocus={() => { setManual(true); setSel(i) }}
                  onClick={() => { setManual(true); setSel(i) }}
                  aria-pressed={sel === i}
                  aria-label={`${x.mes}: receitas ${brl(x.receitas)}, despesas ${brl(x.despesas)}`}
                  className={`group flex h-full flex-1 flex-col justify-end rounded-lg px-0.5 pb-1 transition-colors ${sel === i ? 'bg-[#ECFDF5]' : 'hover:bg-[#F3F4F6]'}`}
                >
                  <div className="flex h-full items-end justify-center gap-1">
                    <span className="w-3 rounded-t bg-[#10B981] transition-[height] duration-700 ease-out sm:w-5" style={{ height: visivel ? `${(x.receitas / MAX) * 100}%` : '0%', transitionDelay: `${i * 70}ms` }} />
                    <span className="w-3 rounded-t bg-[#2563EB] transition-[height] duration-700 ease-out sm:w-5" style={{ height: visivel ? `${(x.despesas / MAX) * 100}%` : '0%', transitionDelay: `${i * 70 + 60}ms` }} />
                  </div>
                  <span className={`mt-1 text-[11px] font-semibold ${sel === i ? 'text-[#047857]' : 'text-[#6B7280]'}`}>{x.mes}</span>
                </button>
              ))}
            </div>
            <div className="mt-2 flex gap-4 text-[11px] text-[#6B7280]">
              <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-[#10B981]" /> Receitas</span>
              <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-[#2563EB]" /> Despesas</span>
            </div>
          </div>

          {/* Detalhe (drill-down) */}
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 lg:col-span-2">
            <p className="text-sm font-bold text-[#111827]">Para onde foi o dinheiro em {m.mes}</p>
            <ul className="mt-3 space-y-2.5">
              {m.categorias.map((c) => (
                <li key={c.nome}>
                  <div className="flex justify-between text-xs"><span className="font-medium text-[#374151]">{c.nome}</span><span className="tabular-nums text-[#6B7280]">{brl(c.valor)}</span></div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#F3F4F6]">
                    <div className="h-full rounded-full bg-[#2563EB] transition-[width] duration-500 ease-out" style={{ width: `${(c.valor / totalCat) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Linha do resultado */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
          <p className="text-sm font-bold text-[#111827]">Resultado mês a mês</p>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mt-3 h-24 w-full overflow-visible" role="img" aria-label="Linha do resultado mensal (exemplo)">
            <polyline points={pontos} fill="none" stroke="#059669" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" style={{ clipPath: visivel ? 'inset(-10% 0 -10% 0)' : 'inset(-10% 100% -10% 0)', transition: 'clip-path 1.4s ease-out' }} />
          </svg>
          <p className="mt-1 text-[11px] text-[#6B7280]">Valores de exemplo, inventados para esta demonstração. No seu dashboard aparecem os seus números.</p>
        </div>
      </div>
    </div>
  )
}
