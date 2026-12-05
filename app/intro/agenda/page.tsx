'use client'

export const dynamic = 'force-dynamic'

import { Suspense } from 'react'
import { AgendaView } from '@/components/orcamentos/agenda-view'

export default function IntroAgendaPage() {
  return <Suspense><AgendaView basePath="/intro/orcamentos" /></Suspense>
}
