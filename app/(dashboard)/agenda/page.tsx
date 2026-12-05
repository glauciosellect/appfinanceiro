'use client'

export const dynamic = 'force-dynamic'

import { Suspense } from 'react'
import { AgendaView } from '@/components/orcamentos/agenda-view'

export default function AgendaPage() {
  return <Suspense><AgendaView basePath="/orcamentos" /></Suspense>
}
