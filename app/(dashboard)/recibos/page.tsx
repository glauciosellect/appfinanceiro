'use client'

export const dynamic = 'force-dynamic'

import { Suspense } from 'react'
import { RecibosView } from '@/components/recibos/recibos-view'

export default function RecibosPage() {
  return <Suspense><RecibosView /></Suspense>
}
