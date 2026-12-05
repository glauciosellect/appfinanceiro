'use client'

export const dynamic = 'force-dynamic'

import { AgendaView } from '@/components/orcamentos/agenda-view'

export default function IntroAgendaPage() {
  return <AgendaView basePath="/intro/orcamentos" />
}
