'use client'

import { useEffect, useState } from 'react'
import { CalendarDays, ClipboardList } from 'lucide-react'
import { agendarServico, criarMembroEquipe, getEquipe } from '@/lib/supabase/pedidos'
import { getIntroConfig } from '@/lib/intro/config'
import { getPerfilEmpresa } from '@/lib/supabase/perfil-empresa'
import { sincronizarServico } from '@/lib/google/sincronizar-client'
import { useToast } from '@/components/ui/toast'
import type { EquipeMembro, Pedido, PedidoItem } from '@/types'

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))

function enderecoCliente(p: Pedido): string {
  const c = p.clientes
  if (!c) return ''
  return [c.endereco && `${c.endereco}${c.numero ? ', ' + c.numero : ''}`, c.complemento, c.bairro, c.cidade && `${c.cidade}${c.estado ? '/' + c.estado : ''}`].filter(Boolean).join(' - ')
}

// Agenda o serviço do orçamento e gera a Ordem de Serviço (sem preços, para a equipe de campo).
export function AgendarServico({ pedido, itens, userId, base, aoSalvar }: {
  base: '' | '/intro'
  pedido: Pedido
  itens: PedidoItem[]
  userId: string
  aoSalvar: (p: Pedido) => void
}) {
  const { toast } = useToast()
  const [data, setData] = useState(pedido.servico_data ?? '')
  const [hora, setHora] = useState(pedido.servico_hora ?? '')
  const [local, setLocal] = useState(pedido.servico_local ?? enderecoCliente(pedido))
  const [obs, setObs] = useState(pedido.servico_obs ?? '')
  const [salvando, setSalvando] = useState(false)
  const [equipe, setEquipe] = useState<EquipeMembro[]>([])
  const [respId, setRespId] = useState(pedido.responsavel_id ?? '')
  const [novoNome, setNovoNome] = useState('')
  useEffect(() => { getEquipe(userId).then(setEquipe).catch(() => {}) }, [userId])
  const respNome = equipe.find((m) => m.id === respId)?.nome ?? pedido.responsavel_nome ?? ''

  async function adicionarPessoa() {
    if (!novoNome.trim()) return
    try {
      const m = await criarMembroEquipe(userId, novoNome)
      setEquipe((p) => [...p, m]); setRespId(m.id); setNovoNome('')
    } catch {
      toast('Não consegui cadastrar. O SQL da equipe já foi rodado no banco?', 'error')
    }
  }

  async function salvar() {
    setSalvando(true)
    try {
      aoSalvar(await agendarServico(userId, pedido.id, { servico_data: data, servico_hora: hora, servico_local: local, servico_obs: obs, responsavel_id: respId || null, responsavel_nome: respNome || null }))
      const g = await sincronizarServico(pedido.id, base)
      if (g.sincronizado) toast('Serviço agendado e enviado ao Google Agenda', 'success')
      else if (g.motivo === 'reconectar') toast('Serviço agendado. Reconecte o Google Agenda na tela Agenda para sincronizar.', 'info')
      else if (g.motivo === 'erro' || (g.falhas ?? 0) > 0) toast('Serviço agendado, mas não consegui enviar ao Google Agenda.', 'error')
      else toast('Serviço agendado', 'success')
    } catch {
      toast('Não consegui salvar. O SQL da agenda já foi rodado no banco?', 'error')
    } finally {
      setSalvando(false)
    }
  }

  async function imprimirOS() {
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

  const campo = 'mt-1 h-12 w-full rounded-xl border border-gray-300 dark:border-gray-600 px-3 bg-white dark:bg-gray-800 dark:text-gray-100'
  return (
    <section className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-3 space-y-3">
      <h2 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100"><CalendarDays className="h-5 w-5 text-emerald-600" />Agendar o serviço</h2>
      <div className="grid grid-cols-2 gap-2">
        <label className="block text-sm">Data<input type="date" value={data} onChange={(e) => setData(e.target.value)} className={campo} /></label>
        <label className="block text-sm">Hora<input type="time" value={hora} onChange={(e) => setHora(e.target.value)} className={campo} /></label>
      </div>
      <label className="block text-sm">Local do serviço<input value={local} onChange={(e) => setLocal(e.target.value)} className={campo} /></label>
      <div className="text-sm">
        <span>Responsável pelo serviço</span>
        <div className="flex gap-2">
          <select value={respId} onChange={(e) => setRespId(e.target.value)} className={campo}>
            <option value="">Sem responsável</option>
            {equipe.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
          </select>
        </div>
        <div className="mt-2 flex gap-2">
          <input value={novoNome} onChange={(e) => setNovoNome(e.target.value)} placeholder="Nova pessoa da equipe" className="h-11 flex-1 rounded-xl border border-gray-300 dark:border-gray-600 px-3 bg-white dark:bg-gray-800 dark:text-gray-100" />
          <button onClick={adicionarPessoa} disabled={!novoNome.trim()} className="h-11 px-4 rounded-xl bg-gray-100 dark:bg-gray-700 font-semibold disabled:opacity-50">Adicionar</button>
        </div>
      </div>
      <label className="block text-sm">Observações<input value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ex.: levar escada, portão azul" className={campo} /></label>
      <div className="flex gap-2">
        <button onClick={salvar} disabled={salvando || !data} className="flex-1 h-12 rounded-2xl bg-emerald-600 text-white font-bold disabled:opacity-50">{salvando ? 'Salvando…' : 'Salvar na agenda'}</button>
        <button onClick={imprimirOS} className="h-12 px-4 rounded-2xl bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-100 font-semibold flex items-center gap-2"><ClipboardList className="h-5 w-5" />Ordem de serviço</button>
      </div>
    </section>
  )
}
