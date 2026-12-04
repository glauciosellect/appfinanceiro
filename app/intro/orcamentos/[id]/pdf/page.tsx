'use client'

export const dynamic = 'force-dynamic'

import { OrcamentoPdfView } from '@/components/orcamentos/orcamento-pdf-view'

export default function IntroOrcamentoPdfPage() {
  return <OrcamentoPdfView basePath="/intro/orcamentos" intro />
}
