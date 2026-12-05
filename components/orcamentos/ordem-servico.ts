import { getIntroConfig } from '@/lib/intro/config'
import { getPerfilEmpresa } from '@/lib/supabase/perfil-empresa'
import type { Pedido, PedidoItem } from '@/types'

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))

export function enderecoCliente(p: Pedido): string {
  const c = p.clientes
  if (!c) return ''
  return [c.endereco && `${c.endereco}${c.numero ? ', ' + c.numero : ''}`, c.complemento, c.bairro, c.cidade && `${c.cidade}${c.estado ? '/' + c.estado : ''}`].filter(Boolean).join(' - ')
}


export interface DadosOS { data: string; hora: string; local: string; obs: string; respNome: string }

// Ordem de Serviço (sem preços) para a equipe de campo.
export async function imprimirOrdemServico(userId: string, pedido: Pedido, itens: PedidoItem[], { data, hora, local, obs, respNome }: DadosOS) {
    const [perfil, intro] = await Promise.all([getPerfilEmpresa(userId).catch(() => null), getIntroConfig(userId).catch(() => null)])
  const emitente = perfil?.nome_fantasia || perfil?.razao_social || intro?.nome_loja || ''
  const w = window.open('', '_blank')
  if (!w) return
  const dataBR = data ? new Date(data + 'T00:00:00').toLocaleDateString('pt-BR') : 'a combinar'
  const linhas = itens.map((i) => `<tr><td>${esc(i.nome_item)}</td><td style="text-align:right">${esc(String(i.quantidade).replace('.', ','))}</td><td class="chk">☐</td></tr>`).join('')
  w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>OS ${esc(pedido.numero_sequencial)}</title>
<style>body{font-family:Arial,sans-serif;color:#111;margin:28px}.box{border:2px solid #333;padding:20px;max-width:760px;margin:auto}h1{margin:0;text-align:center;letter-spacing:2px}
table{width:100%;border-collapse:collapse;margin:12px 0}td,th{border:1px solid #888;padding:6px;font-size:13px}th{background:#eee;text-align:left}.chk{width:40px;text-align:center}
.lin{margin-top:40px;display:flex;gap:40px}.lin div{flex:1;border-top:1px solid #333;text-align:center;padding-top:4px;font-size:12px}p{margin:4px 0}</style></head><body><div class="box">
<h1>ORDEM DE SERVIÇO</h1><p style="text-align:center;color:#555">Nº ${esc(pedido.numero_sequencial)}${emitente ? ' · ' + esc(emitente) : ''}</p>
<p><b>Cliente:</b> ${esc(pedido.clientes?.nome ?? '')}${pedido.clientes?.telefone ? ' · ' + esc(pedido.clientes.telefone) : ''}</p>
<p><b>Local:</b> ${esc(local || 'a informar')}</p>${respNome ? `<p><b>Responsável:</b> ${esc(respNome)}</p>` : ''}<p><b>Data:</b> ${esc(dataBR)}${hora ? ' às ' + esc(hora) : ''}</p>
${pedido.titulo ? `<p><b>Serviço:</b> ${esc(pedido.titulo)}</p>` : ''}${obs ? `<p><b>Observações:</b> ${esc(obs)}</p>` : ''}
<table><thead><tr><th>Item / material</th><th style="text-align:right">Qtd</th><th class="chk">OK</th></tr></thead><tbody>${linhas}</tbody></table>
<p><b>Anotações do serviço:</b></p><div style="height:90px;border:1px solid #888"></div>
<div class="lin"><div>Responsável pela execução</div><div>Cliente (aceite do serviço)</div></div></div><script>window.onload=function(){window.print()}</script></body></html>`)
  w.document.close()
  }
