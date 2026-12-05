import type { Pedido } from '@/types'

export interface Novidade { id: string; quando: number; texto: string }

// Aviso ao dono: o que os clientes fizeram nos últimos dias (aceitou, recusou, abriu o link). Função pura.
export function novidadesPedidos(pedidos: Pedido[], agoraMs: number, dias = 3, max = 5): Novidade[] {
  const limite = agoraMs - dias * 24 * 3600 * 1000
  const itens: Novidade[] = []
  for (const p of pedidos) {
    if (p.status === 'cancelado') continue
    const nome = p.clientes?.nome ?? 'Cliente'
    const aceito = p.aceito_em ? Date.parse(p.aceito_em) : 0
    const recusado = p.recusado_em ? Date.parse(p.recusado_em) : 0
    const visto = p.visto_em ? Date.parse(p.visto_em) : 0
    if (aceito > limite) itens.push({ id: p.id, quando: aceito, texto: `✅ ${nome} aceitou o orçamento Nº ${p.numero_sequencial}` })
    else if (recusado > limite) itens.push({ id: p.id, quando: recusado, texto: `❌ ${nome} recusou o orçamento Nº ${p.numero_sequencial}${p.recusa_motivo ? `: “${p.recusa_motivo}”` : ''}` })
    else if (visto > limite && !aceito && !recusado) itens.push({ id: p.id, quando: visto, texto: `👀 ${nome} abriu o orçamento Nº ${p.numero_sequencial}` })
  }
  return itens.sort((a, b) => b.quando - a.quando).slice(0, max)
}
