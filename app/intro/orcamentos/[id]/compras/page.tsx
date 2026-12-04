'use client'

export const dynamic = 'force-dynamic'

import { ListaCompras } from '@/components/orcamentos/lista-compras'

export default function ComprasPage() {
  return <ListaCompras basePath="/intro/orcamentos" />
}
