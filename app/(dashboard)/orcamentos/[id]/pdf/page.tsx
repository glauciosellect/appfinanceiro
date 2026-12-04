'use client'

export const dynamic = 'force-dynamic'

import { OrcamentoPdfView } from '@/components/orcamentos/orcamento-pdf-view'

export default function OrcamentoPdfPage() {
  return <OrcamentoPdfView basePath="/orcamentos" />
}
