// CMV real: soma quantidade × custo dos lotes vendidos (vendas concluídas do PDV, itens não cancelados).
import { createClient } from '@/lib/supabase/client'
import { somarDias, type Intervalo } from '@/lib/dashboard/periodo'

const PAGINA = 1000
const MAX_PAGINAS = 30

/** Soma quantidade × custo dos lotes vendidos (vendas concluídas, itens não cancelados) no intervalo. */
export async function cmvDoIntervalo(i: Intervalo): Promise<{ total: number; truncado: boolean }> {
  const supabase = createClient()
  const ini = `${i.ini}T00:00:00-03:00`
  const fimExcl = `${somarDias(i.fim, 1)}T00:00:00-03:00`
  let total = 0
  for (let p = 0; p < MAX_PAGINAS; p++) {
    const { data, error } = await supabase
      .from('venda_item_lotes')
      .select('quantidade,custo_unitario,vendas!inner(status,created_at)')
      .eq('cancelado', false)
      .eq('vendas.status', 'concluida')
      .gte('vendas.created_at', ini)
      .lt('vendas.created_at', fimExcl)
      .order('id')
      .range(p * PAGINA, p * PAGINA + PAGINA - 1)
    if (error) throw new Error(error.message)
    for (const r of data ?? []) total += Number(r.quantidade) * Number(r.custo_unitario)
    if ((data?.length ?? 0) < PAGINA) return { total, truncado: false }
  }
  return { total, truncado: true }
}

