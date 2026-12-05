'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { Sidebar } from '@/components/layout/sidebar'
import { Header } from '@/components/layout/header'
import { SubscriptionGuard } from '@/components/subscription/subscription-guard'
import { PaletaDeComandos } from '@/components/ajuda/paleta'
import { SeletorPlano } from '@/components/vitalicio/seletor-plano'
import { AvisoPagamento } from '@/components/subscription/aviso-pagamento'

interface DashboardLayoutProps {
  children: React.ReactNode
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const pathname = usePathname()
  // O PDV ocupa a tela toda, sem menu nem cabeçalho (igual ao PDV do Intro)
  const modoPdv = pathname === '/pdv'

  return (
    <SubscriptionGuard>
      <SeletorPlano />
      <PaletaDeComandos versao="padrao" />
      {modoPdv ? (
        <div className="h-screen overflow-y-auto bg-gray-50 dark:bg-slate-950 p-4 lg:p-6">
          <div className="-mx-4 -mt-4 lg:-mx-6 lg:-mt-6 mb-4"><AvisoPagamento /></div>
          {children}
        </div>
      ) : (
        <div className="flex h-screen bg-gray-50 dark:bg-slate-950 overflow-hidden">
          <div className="print:hidden">
            <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
          </div>
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <div className="print:hidden">
              <Header onMenuClick={() => setSidebarOpen(true)} />
            </div>
            <AvisoPagamento />
            <main className="flex-1 overflow-y-auto p-4 lg:p-6 print:overflow-visible print:p-0">
              {children}
            </main>
          </div>
        </div>
      )}
    </SubscriptionGuard>
  )
}
