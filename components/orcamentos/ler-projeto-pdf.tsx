'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { FileSearch, Loader2, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { FolhaCelular } from '@/components/orcamentos/folha-celular'
import { Bloco } from '@/components/orcamentos/assistente-cftv'
import type { NovoItem } from '@/components/orcamentos/adicionar-item'
import { FRANQUIA_MENSAL, TAMANHO_MAX_PDF } from '@/lib/orcamento/ia/constantes'
import { lerNumero, textoNumero } from '@/lib/orcamento/numero'

interface Linha { descricao: string; quantidade: string; unidade: string; ambiente?: string }

// PRO/PREMIUM: a IA lê o PDF do projeto e sugere uma lista de itens. Vira RASCUNHO editável:
// nada entra no orçamento sem o usuário conferir e confirmar. Sem preços: o usuário informa depois.
export function LerProjetoPdf({ userId, onAdicionarLinhas }: { userId: string; onAdicionarLinhas: (itens: NovoItem[]) => Promise<void> }) {
  const [aberta, setAberta] = useState(false)
  const [usadas, setUsadas] = useState<number | null>(null)
  const [lendo, setLendo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [linhas, setLinhas] = useState<Linha[] | null>(null)
  const [obs, setObs] = useState('')
  const [enviando, setEnviando] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const contar = useCallback(async () => {
    const mes = new Date().toISOString().slice(0, 7)
    const { count } = await createClient().from('leituras_projeto').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('mes', mes)
    setUsadas(count ?? 0)
  }, [userId])
  useEffect(() => { if (aberta) contar().catch(() => {}) }, [aberta, contar])

  const restantes = usadas === null ? null : Math.max(0, FRANQUIA_MENSAL - usadas)

  async function enviar(arquivo: File) {
    setErro(null)
    if (arquivo.type !== 'application/pdf') { setErro('Envie um arquivo PDF.'); return }
    if (arquivo.size > TAMANHO_MAX_PDF) { setErro('O PDF passa de 10 MB. Envie um arquivo menor.'); return }
    setLendo(true)
    try {
      const fd = new FormData()
      fd.append('arquivo', arquivo)
      const r = await fetch('/api/orcamento/ler-projeto', { method: 'POST', body: fd })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setErro(j.error ?? 'Não consegui ler o projeto.'); return }
      setLinhas((j.itens as { descricao: string; quantidade: number; unidade: string; ambiente?: string }[]).map((i) => ({
        descricao: i.descricao, quantidade: textoNumero(i.quantidade), unidade: i.unidade, ambiente: i.ambiente,
      })))
      setObs(j.observacoes ?? '')
      setUsadas(FRANQUIA_MENSAL - (j.restantes ?? 0))
    } catch {
      setErro('Falha de conexão. Tente de novo.')
    } finally {
      setLendo(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function confirmar() {
    if (!linhas || enviando) return
    const validas = linhas.filter((l) => l.descricao.trim() && lerNumero(l.quantidade) > 0)
    if (validas.length === 0) return
    setEnviando(true)
    try {
      await onAdicionarLinhas(validas.map((l) => ({
        tipo: 'produto' as const, item_id: null,
        nome: `${l.descricao.trim()}${l.ambiente ? ` (${l.ambiente})` : ''}${l.unidade === 'm' ? ' (m)' : ''}`,
        quantidade: lerNumero(l.quantidade), preco: 0,
      })))
      setLinhas(null); setAberta(false)
    } finally { setEnviando(false) }
  }

  const botao = 'h-11 px-4 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 flex items-center gap-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200'
  return (
    <>
      <button onClick={() => setAberta(true)} className={botao}><FileSearch className="h-4 w-4" />Ler projeto em PDF (IA)</button>
      <FolhaCelular aberta={aberta} titulo="Ler projeto em PDF (IA)" onFechar={() => { setAberta(false); setLinhas(null); setErro(null) }}>
        <div className="space-y-5">
          <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-900">
            A IA pode errar contagens. Ela só sugere uma lista: você confere e edita antes de adicionar ao orçamento. Os valores ficam em branco para você preencher.
          </p>
          <p className="text-sm text-gray-600">
            {restantes === null ? 'Franquia: ' + FRANQUIA_MENSAL + ' leituras por mês.' : `Leituras restantes neste mês: ${restantes} de ${FRANQUIA_MENSAL}.`} PDF de até 10 MB.
          </p>
          {!linhas && (
            <>
              <input ref={inputRef} type="file" accept="application/pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) enviar(f) }} />
              <button onClick={() => inputRef.current?.click()} disabled={lendo || restantes === 0}
                className="w-full h-14 rounded-2xl bg-emerald-600 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50">
                {lendo ? <><Loader2 className="h-5 w-5 animate-spin" />Lendo o projeto (pode levar 1 minuto)…</> : <><FileSearch className="h-5 w-5" />Escolher PDF do projeto</>}
              </button>
              {restantes === 0 && <p className="text-sm text-red-600">Você usou as leituras deste mês. Elas voltam no mês que vem.</p>}
            </>
          )}
          {erro && <p className="text-sm text-red-600">{erro}</p>}
          {linhas && (
            <Bloco titulo="Rascunho da leitura (edite antes de adicionar)">
              {linhas.length === 0 && <p className="text-sm text-gray-500">A IA não encontrou itens contáveis neste PDF.</p>}
              <ul className="space-y-2">
                {linhas.map((l, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <input value={l.descricao} onChange={(e) => setLinhas((p) => p!.map((x, j) => (j === i ? { ...x, descricao: e.target.value } : x)))}
                      className="h-11 flex-1 min-w-0 rounded-xl border border-gray-300 px-3 text-sm dark:bg-gray-800" aria-label="Descrição" />
                    <input value={l.quantidade} inputMode="decimal" onChange={(e) => setLinhas((p) => p!.map((x, j) => (j === i ? { ...x, quantidade: e.target.value } : x)))}
                      className="h-11 w-16 rounded-xl border border-gray-300 px-2 text-center text-sm dark:bg-gray-800" aria-label="Quantidade" />
                    <span className="w-6 text-xs text-gray-500">{l.unidade}</span>
                    <button onClick={() => setLinhas((p) => p!.filter((_, j) => j !== i))} aria-label="Remover" className="h-11 w-9 text-gray-400"><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
              {obs && <p className="text-sm text-amber-800"><b>A IA avisou:</b> {obs}</p>}
              <button onClick={confirmar} disabled={enviando || linhas.length === 0}
                className="w-full h-14 rounded-2xl bg-emerald-600 text-white font-bold disabled:opacity-50">
                {enviando ? 'Adicionando…' : 'Conferi: adicionar ao orçamento'}
              </button>
            </Bloco>
          )}
        </div>
      </FolhaCelular>
    </>
  )
}
