// Chamado pelo navegador depois de agendar, alterar, concluir ou excluir um serviço.
// Nunca atrapalha o fluxo: se o Google não estiver conectado ou falhar, devolve o motivo e o serviço continua salvo.
export type ResultadoSync = { sincronizado: boolean; motivo?: 'nao_conectado' | 'reconectar' | 'erro'; falhas?: number; ok?: number; total?: number }

export async function sincronizarServico(pedidoId: string, base: '' | '/intro'): Promise<ResultadoSync> {
  try {
    const r = await fetch('/api/google-agenda/sincronizar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pedidoId, base }) })
    if (!r.ok) return { sincronizado: false, motivo: 'erro' }
    return await r.json() as ResultadoSync
  } catch {
    return { sincronizado: false, motivo: 'erro' }
  }
}

export async function sincronizarTodos(base: '' | '/intro'): Promise<ResultadoSync> {
  try {
    const r = await fetch('/api/google-agenda/sincronizar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ todos: true, base }) })
    if (!r.ok) return { sincronizado: false, motivo: 'erro' }
    return await r.json() as ResultadoSync
  } catch {
    return { sincronizado: false, motivo: 'erro' }
  }
}
