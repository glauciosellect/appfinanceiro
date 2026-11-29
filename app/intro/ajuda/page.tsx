'use client'

import { CentralAjuda } from '@/components/ajuda/central-ajuda'

export default function IntroAjudaPage() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Central de Ajuda</h1>
        <p className="text-sm text-gray-500">Roteiros passo a passo e a explicação de cada tela</p>
      </div>
      <CentralAjuda versao="intro" />
    </div>
  )
}
