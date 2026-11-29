import Link from 'next/link'
import { ArrowRight, CheckCircle2, HelpCircle, ShieldCheck, TrendingUp } from 'lucide-react'
import { BotaoTesteGratis } from '@/components/marketing/escolha-versao'
import { Button } from '@/components/ui/button'

/* Capa (hero) do SyncroMoney — verde esmeralda como cor da marca.
   Server component: só HTML/SVG/CSS, sem JS no cliente (o botão de teste grátis é o único client). */

const WHATSAPP_NUMBER = '5532982022232'
const waLink = (message: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`

// Dados ilustrativos do mockup (os mesmos que já apareciam na capa anterior)
const ENTRADAS = [70, 55, 80, 65, 90, 75]
const SAIDAS = [45, 60, 50, 55, 40, 48]
const MESES = ['Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov']

const W = 340
const H = 100
function pontos(serie: number[]) {
  return serie.map((v, i) => [(i / (serie.length - 1)) * W, H - (v / 100) * (H - 12) - 4] as const)
}
// curva suave (Catmull-Rom → Bézier)
function curva(p: ReadonlyArray<readonly [number, number]>) {
  let d = `M${p[0][0]},${p[0][1]}`
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i]
    const p1 = p[i]
    const p2 = p[i + 1]
    const p3 = p[i + 2] ?? p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`
  }
  return d
}

function FluxoChart() {
  const pe = pontos(ENTRADAS)
  const ps = pontos(SAIDAS)
  const linhaE = curva(pe)
  const linhaS = curva(ps)
  const areaE = `${linhaE} L${W},${H} L0,${H} Z`
  const ultimo = pe[pe.length - 1]
  return (
    <svg viewBox={`-8 0 ${W + 16} ${H + 16}`} className="h-auto w-full" role="img" aria-label="Gráfico de fluxo de caixa dos últimos 6 meses">
      <defs>
        <linearGradient id="hm-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#10B981" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((g) => (
        <line key={g} x1="0" x2={W} y1={H * g} y2={H * g} stroke="#10B981" strokeOpacity="0.12" strokeDasharray="3 4" />
      ))}
      <path d={areaE} fill="url(#hm-area)" className="hm-fade" />
      <path d={linhaS} fill="none" stroke="#FB7185" strokeOpacity="0.8" strokeWidth="2" strokeLinecap="round" pathLength={1} className="hm-draw hm-draw-2" />
      <path d={linhaE} fill="none" stroke="#34D399" strokeWidth="2.5" strokeLinecap="round" pathLength={1} className="hm-draw" />
      <circle cx={ultimo[0]} cy={ultimo[1]} r="6" fill="#34D399" opacity="0.25" className="hm-ping" />
      <circle cx={ultimo[0]} cy={ultimo[1]} r="3.2" fill="#ECFDF5" stroke="#10B981" strokeWidth="2" />
      {MESES.map((m, i) => (
        <text key={m} x={(i / (MESES.length - 1)) * W} y={H + 13} textAnchor={i === 0 ? 'start' : i === MESES.length - 1 ? 'end' : 'middle'} fontSize="8" fill="#6EE7B7" fillOpacity="0.6">
          {m}
        </text>
      ))}
    </svg>
  )
}

function HeroDashboard() {
  return (
    <div className="pointer-events-none select-none overflow-hidden rounded-2xl border border-emerald-300/20 bg-[#06281F]/80 shadow-[0_30px_80px_-20px_rgba(16,185,129,0.45)] backdrop-blur-xl">
      {/* chrome */}
      <div className="flex items-center gap-1.5 border-b border-emerald-300/10 bg-white/[0.03] px-4 py-3">
        <span className="h-3 w-3 rounded-full bg-[#FF5F57]" />
        <span className="h-3 w-3 rounded-full bg-[#FEBC2E]" />
        <span className="h-3 w-3 rounded-full bg-[#28C840]" />
        <div className="ml-3 flex h-5 max-w-44 flex-1 items-center rounded-md bg-white/[0.06] px-3">
          <span className="text-[10px] text-emerald-100/60">syncromoney.com.br/dashboard</span>
        </div>
      </div>

      <div className="space-y-3 p-4">
        {/* KPIs */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'A Receber', value: 'R$ 12.450', cor: '#34D399', w: '75%' },
            { label: 'A Pagar', value: 'R$ 8.230', cor: '#FB7185', w: '55%' },
            { label: 'Saldo', value: 'R$ 4.220', cor: '#ECFDF5', w: '40%' },
          ].map((c, i) => (
            <div key={c.label} className="rounded-xl border border-emerald-300/10 bg-white/[0.04] p-2.5">
              <p className="text-[9px] font-medium text-emerald-100/60">{c.label}</p>
              <p className="mt-1 text-[12px] font-bold" style={{ color: c.cor }}>{c.value}</p>
              <div className="mt-1.5 h-1 w-full rounded-full bg-white/10">
                <div className="hm-bar h-1 rounded-full" style={{ background: c.cor, ['--w' as string]: c.w, animationDelay: `${0.4 + i * 0.12}s` }} />
              </div>
            </div>
          ))}
        </div>

        {/* gráfico */}
        <div className="rounded-xl border border-emerald-300/10 bg-white/[0.04] p-3">
          <div className="mb-1 flex items-center justify-between">
            <p className="text-[9px] font-semibold text-emerald-50">Fluxo de Caixa — últimos 6 meses</p>
            <div className="flex gap-3">
              <span className="flex items-center gap-1 text-[8px] text-emerald-100/70"><span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />Entradas</span>
              <span className="flex items-center gap-1 text-[8px] text-emerald-100/70"><span className="h-1.5 w-1.5 rounded-full bg-[#FB7185]" />Saídas</span>
            </div>
          </div>
          <FluxoChart />
        </div>

        {/* contas */}
        <div className="rounded-xl border border-emerald-300/10 bg-white/[0.04] p-3">
          <p className="mb-2 text-[9px] font-semibold text-emerald-50">Contas a Receber</p>
          <div className="space-y-1.5">
            {[
              { n: 'Empresa ABC Ltda', v: 'R$ 3.200', s: 'Recebido', c: '#34D399', bg: 'rgba(52,211,153,.15)' },
              { n: 'João Silva ME', v: 'R$ 1.800', s: 'Vence hoje', c: '#FBBF24', bg: 'rgba(251,191,36,.15)' },
              { n: 'Tech Solutions', v: 'R$ 5.400', s: 'Em aberto', c: '#A7F3D0', bg: 'rgba(167,243,208,.12)' },
            ].map((r) => (
              <div key={r.n} className="flex items-center justify-between">
                <p className="max-w-[42%] truncate text-[9px] font-medium text-emerald-50">{r.n}</p>
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] font-bold" style={{ color: r.c }}>{r.v}</span>
                  <span className="rounded-full px-1.5 py-0.5 text-[8px] font-semibold" style={{ color: r.c, background: r.bg }}>{r.s}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function HeroSyncroMoney() {
  return (
    <section className="relative overflow-hidden bg-[#041F18] py-14 sm:py-20 lg:py-24">
      <style>{`
        @keyframes hm-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
        .hm-draw { stroke-dasharray: 1; animation: hm-draw 1.6s cubic-bezier(.16,1,.3,1) .5s both; }
        .hm-draw-2 { animation-delay: .75s; }
        @keyframes hm-fade { from { opacity: 0; } to { opacity: 1; } }
        .hm-fade { animation: hm-fade 1.4s ease-out 1s both; }
        @keyframes hm-ping { 0% { transform: scale(1); opacity: .5; } 100% { transform: scale(2.6); opacity: 0; } }
        .hm-ping { transform-box: fill-box; transform-origin: center; animation: hm-ping 2.2s ease-out 2s infinite; }
        @keyframes hm-bar { from { width: 0; } to { width: var(--w); } }
        .hm-bar { animation: hm-bar 1.2s cubic-bezier(.16,1,.3,1) both; }
        @keyframes hm-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
        .hm-float { animation: hm-float 6s ease-in-out infinite; }
        .hm-float-b { animation: hm-float 7s ease-in-out -2s infinite; }
        @keyframes hm-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
        .hm-rise { animation: hm-rise .8s cubic-bezier(.16,1,.3,1) both; }
        @keyframes hm-sheen { 0% { background-position: 0% 50%; } 100% { background-position: 200% 50%; } }
        .hm-sheen {
          background: linear-gradient(90deg, #34D399, #A7F3D0, #10B981, #A7F3D0, #34D399);
          background-size: 200% auto; -webkit-background-clip: text; background-clip: text; color: transparent;
          animation: hm-sheen 7s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .hm-draw,.hm-fade,.hm-ping,.hm-bar,.hm-float,.hm-float-b,.hm-rise,.hm-sheen { animation: none !important; }
          .hm-draw { stroke-dashoffset: 0; }
        }
      `}</style>

      {/* fundo: grade + luzes esmeralda estáticas (sem pulso) */}
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'linear-gradient(#6EE7B7 1px, transparent 1px), linear-gradient(to right, #6EE7B7 1px, transparent 1px)', backgroundSize: '44px 44px', maskImage: 'radial-gradient(ellipse at 70% 40%, #000 20%, transparent 75%)', WebkitMaskImage: 'radial-gradient(ellipse at 70% 40%, #000 20%, transparent 75%)' }} />
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[620px] w-[620px] rounded-full bg-emerald-500/25 blur-[120px]" />
      <div aria-hidden className="pointer-events-none absolute -bottom-52 -left-32 h-[480px] w-[480px] rounded-full bg-emerald-400/10 blur-[110px]" />

      <div className="relative mx-auto max-w-6xl px-5">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_1fr]">
          {/* copy */}
          <div className="text-left">
            <div className="hm-rise mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1.5">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <span className="text-xs font-semibold text-emerald-200">500+ empresas já controlam suas finanças</span>
            </div>

            <h1 className="hm-rise text-[2.5rem] font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-[3.6rem]" style={{ animationDelay: '.08s' }}>
              O controle financeiro que <span className="hm-sheen whitespace-nowrap">sua empresa</span> precisa
            </h1>

            <p className="hm-rise mt-6 max-w-lg text-base leading-relaxed text-emerald-50/70 sm:text-lg" style={{ animationDelay: '.16s' }}>
              Contas a pagar e receber, cartões, orçamentos, clientes, fornecedores e fluxo de caixa em um só lugar — simples, rápido e sem planilhas.
            </p>

            <div className="hm-rise mt-9 flex flex-col gap-3 sm:flex-row sm:items-center" style={{ animationDelay: '.24s' }}>
              <BotaoTesteGratis
                size="lg"
                className="h-12 w-full gap-2 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-500 px-8 text-base font-bold text-[#032A1F] shadow-[0_10px_30px_-6px_rgba(16,185,129,0.65)] transition-all hover:-translate-y-0.5 hover:from-emerald-300 hover:to-emerald-400 sm:w-auto"
              >
                Começar 14 dias grátis
                <ArrowRight className="h-4 w-4" />
              </BotaoTesteGratis>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="h-12 w-full rounded-xl border-emerald-300/25 bg-white/5 text-emerald-50 hover:bg-white/10 hover:text-white sm:w-auto"
              >
                <Link href="/login">Já tenho conta</Link>
              </Button>
            </div>

            <p className="hm-rise mt-5 flex items-center gap-1.5 text-xs text-emerald-100/60" style={{ animationDelay: '.3s' }}>
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              14 dias grátis · Sem cartão de crédito · Cancele quando quiser
            </p>

            <a
              href={waLink('Olá! Tenho uma dúvida sobre o SyncroMoney antes de começar.')}
              target="_blank"
              rel="noopener noreferrer"
              className="hm-rise mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-emerald-200 hover:underline"
              style={{ animationDelay: '.36s' }}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              Tire suas dúvidas no WhatsApp
            </a>
          </div>

          {/* mockup */}
          <div className="relative mx-auto w-full max-w-[520px] lg:max-w-none">
            <div aria-hidden className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-emerald-400/20 via-transparent to-emerald-600/10 blur-2xl" />
            <div className="hm-float lg:[transform:perspective(1600px)_rotateY(-6deg)_rotateX(2deg)]">
              <HeroDashboard />
            </div>

            {/* chips flutuantes */}
            <div className="hm-float-b absolute -left-3 top-10 hidden items-center gap-2 rounded-xl border border-emerald-300/20 bg-[#0A3A2C]/90 px-3 py-2 shadow-xl backdrop-blur sm:flex lg:-left-8">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-400/20"><CheckCircle2 className="h-4 w-4 text-emerald-300" /></span>
              <span className="leading-tight">
                <span className="block text-[10px] text-emerald-100/60">Recebido</span>
                <span className="block text-xs font-bold text-white">R$ 3.200</span>
              </span>
            </div>
            <div className="hm-float absolute -bottom-5 right-2 hidden items-center gap-2 rounded-xl border border-emerald-300/20 bg-[#0A3A2C]/90 px-3 py-2 shadow-xl backdrop-blur sm:flex lg:-right-4">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-400/20"><TrendingUp className="h-4 w-4 text-emerald-300" /></span>
              <span className="leading-tight">
                <span className="block text-[10px] text-emerald-100/60">Saldo</span>
                <span className="block text-xs font-bold text-white">R$ 4.220</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
