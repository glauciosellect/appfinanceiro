'use client'

import { CentralAjuda } from '@/components/ajuda/central-ajuda'

export default function AjudaPage() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Central de Ajuda</h1>
        <p className="text-sm text-gray-500">Roteiros passo a passo, a explicação de cada tela e o manual</p>
      </div>
      <CentralAjuda versao="padrao" />
    </div>
  )
}
