import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import Script from 'next/script'
import Image from 'next/image'
import type { Metadata } from 'next'
import { BotaoTesteGratis } from '@/components/marketing/escolha-versao'
import { Button } from '@/components/ui/button'
import { LandingPageContent } from '@/components/marketing/landing-page'

export const metadata: Metadata = {
  title: { absolute: 'SyncroMoney: financeiro, orçamentos e PDV para MEI e Simples Nacional' },
  description: 'Três versões do SyncroMoney: INTRO para organizar e orçar, PRO para gestão financeira completa e PREMIUM com PDV fiscal e notas fiscais. Para MEI e Simples Nacional. 14 dias grátis, sem cartão.',
}

const NAV = [
  { href: '#intro', label: 'INTRO' },
  { href: '#pro', label: 'PRO' },
  { href: '#premium', label: 'PREMIUM' },
  { href: '#orcamentos', label: 'Orçamentos' },
  { href: '#dashboard', label: 'Dashboard' },
  { href: '#precos', label: 'Preços' },
  { href: '#duvidas', label: 'Dúvidas' },
]

function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-4 px-5">
        <Link href="/" aria-label="SyncroMoney">
          <Image src="/logo-syncromoney-recortada.png" alt="SyncroMoney" width={445} height={110} className="h-10 w-auto object-contain logo-img sm:h-14" priority />
        </Link>
        <nav className="hidden items-center gap-7 md:flex">
          {NAV.map(({ href, label }) => (
            <Link key={href} href={href} className="text-sm font-medium text-[#374151] transition-colors hover:text-[#059669]">{label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild className="hidden text-[#374151] hover:text-[#111827] sm:inline-flex">
            <Link href="/login">Entrar</Link>
          </Button>
          <BotaoTesteGratis size="sm" className="bg-[#059669] px-4 font-bold text-white shadow-sm hover:bg-[#047857]">
            Teste grátis<span className="hidden sm:inline"> — 14 dias</span>
          </BotaoTesteGratis>
        </div>
      </div>
      <div className="flex items-center gap-1 overflow-x-auto border-t border-[#F3F4F6] bg-white px-5 py-2 md:hidden">
        {[...NAV, { href: '/login', label: 'Entrar' }].map(({ href, label }) => (
          <Link key={href} href={href} className="shrink-0 rounded-full border border-[#E5E7EB] px-3 py-1 text-xs font-medium text-[#374151] transition-colors hover:border-[#059669] hover:text-[#059669]">{label}</Link>
        ))}
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="border-t border-[#E5E7EB] bg-[#F9FAFB]">
      <div className="mx-auto max-w-6xl px-5 py-10">
        <div className="flex flex-col gap-8 md:flex-row md:justify-between">
          <div className="flex flex-col gap-3">
            <Image src="/logo-syncromoney-recortada.png" alt="SyncroMoney" width={445} height={110} className="h-12 w-auto object-contain logo-img" />
            <p className="max-w-xs text-xs leading-relaxed text-[#6B7280]">
              Financeiro, orçamentos e PDV para MEI e Simples Nacional.
            </p>
            <a href="mailto:syncromoney@nusystem.com.br" className="text-xs font-medium text-[#047857] hover:underline">syncromoney@nusystem.com.br</a>
          </div>
          <div className="grid grid-cols-2 gap-10">
            {[
              { title: 'Produto', items: [{ label: 'INTRO', href: '#intro' }, { label: 'PRO', href: '#pro' }, { label: 'PREMIUM', href: '#premium' }, { label: 'Comparar', href: '#comparar' }, { label: 'Preços', href: '#precos' }, { label: 'Entrar', href: '/login' }] },
              { title: 'Legal', items: [{ label: 'Privacidade', href: '/privacidade' }, { label: 'Termos', href: '/termos' }, { label: 'Cookies', href: '/cookies' }] },
            ].map(({ title, items }) => (
              <div key={title}>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#111827]">{title}</p>
                <ul className="space-y-2">
                  {items.map((item) => (
                    <li key={item.label}><Link href={item.href} className="text-xs text-[#6B7280] transition-colors hover:text-[#111827]">{item.label}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-[#E5E7EB] pt-6 sm:flex-row">
          <p className="text-xs text-[#6B7280]">
            © {new Date().getFullYear()} SyncroMoney, um produto{' '}
            <a href="https://nusystem.com.br" target="_blank" rel="noopener noreferrer" className="underline">NuSystem Tecnologia</a>. Todos os direitos reservados.
          </p>
          <p className="text-xs text-[#6B7280]">Feito no Brasil</p>
        </div>
      </div>
    </footer>
  )
}

export default async function RootPage() {
  const supabase = await createClient()
  const { data: { session } } = await supabase.auth.getSession()

  if (session) {
    redirect('/dashboard')
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />
      <main className="flex-1">
        <LandingPageContent />
      </main>
      <Footer />
      {/* Agente de atendimento (SyncroFlow): chat do site, só na página pública. Canal próprio do SyncroMoney. */}
      <Script
        src="https://api.syncroflow.io/widget.js"
        data-channel={process.env.NEXT_PUBLIC_SYNCROFLOW_WIDGET_CHANNEL || 'cmwnvtklc000l14q81e428lpw'}
        strategy="afterInteractive"
      />
    </div>
  )
}
