'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Compass, CornerDownLeft, ListChecks } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { PALAVRAS } from '@/lib/ajuda/conteudo'
import type { VersaoAjuda } from '@/lib/ajuda/menu'
import { normalizar, useConteudoAjuda } from '@/components/ajuda/use-conteudo'

export const EVENTO_ABRIR_PALETA = 'syncromoney:abrir-paleta'

interface Item { tipo: 'tela' | 'roteiro'; titulo: string; detalhe: string; href: string; texto: string }

/** Busca "Ir para…" (Ctrl + K): acha uma tela ou um roteiro pelo que a pessoa quer fazer. */
export function PaletaDeComandos({ versao }: { versao: VersaoAjuda }) {
  const router = useRouter()
  const { ajudas, roteiros } = useConteudoAjuda(versao)
  const [aberta, setAberta] = useState(false)
  const [busca, setBusca] = useState('')
  const [selecionado, setSelecionado] = useState(0)
  const listaRef = useRef<HTMLUListElement>(null)

  const itens = useMemo<Item[]>(() => {
    const telas: Item[] = Object.entries(ajudas).map(([href, a]) => ({
      tipo: 'tela', titulo: a.titulo, detalhe: a.oQueFaz, href,
      texto: normalizar([a.titulo, a.oQueE, a.oQueFaz, ...(PALAVRAS[href] ?? [])].join(' ')),
    }))
    const rots: Item[] = roteiros.map((c) => ({
      tipo: 'roteiro', titulo: c.titulo, detalhe: c.resumo, href: c.href,
      texto: normalizar([c.titulo, c.resumo, ...c.palavras].join(' ')),
    }))
    return [...rots, ...telas]
  }, [ajudas, roteiros])

  const resultados = useMemo(() => {
    const termos = normalizar(busca).split(/\s+/).filter(Boolean)
    if (termos.length === 0) return itens.filter((i) => i.tipo === 'roteiro').slice(0, 7)
    return itens
      .filter((i) => termos.every((t) => i.texto.includes(t)))
      .sort((a, b) => {
        const ta = termos.every((t) => normalizar(a.titulo).includes(t)) ? 0 : 1
        const tb = termos.every((t) => normalizar(b.titulo).includes(t)) ? 0 : 1
        return ta - tb
      })
      .slice(0, 8)
  }, [busca, itens])

  useEffect(() => {
    const aoTecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setAberta((v) => !v)
      }
    }
    const aoEvento = () => setAberta(true)
    window.addEventListener('keydown', aoTecla)
    window.addEventListener(EVENTO_ABRIR_PALETA, aoEvento)
    return () => {
      window.removeEventListener('keydown', aoTecla)
      window.removeEventListener(EVENTO_ABRIR_PALETA, aoEvento)
    }
  }, [])

  useEffect(() => {
    listaRef.current?.querySelector(`[data-indice="${selecionado}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [selecionado])

  function ir(item: Item) {
    setAberta(false)
    setBusca('')
    setSelecionado(0)
    router.push(item.href)
  }

  function aoTeclar(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelecionado((i) => Math.min(i + 1, resultados.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelecionado((i) => Math.max(i - 1, 0)) }
    else if (e.key === 'Enter' && resultados[selecionado]) { e.preventDefault(); ir(resultados[selecionado]) }
  }

  return (
    <Dialog open={aberta} onOpenChange={(v) => { setAberta(v); if (!v) { setBusca(''); setSelecionado(0) } }}>
      <DialogContent className="top-[20%] max-w-xl translate-y-0 gap-0 p-0" onKeyDown={aoTeclar}>
        <DialogTitle className="sr-only">Ir para</DialogTitle>
        <DialogDescription className="sr-only">Digite o que você quer fazer ou o nome de uma tela.</DialogDescription>
        <div className="border-b px-4 py-3">
          <input
            autoFocus
            value={busca}
            onChange={(e) => { setBusca(e.target.value); setSelecionado(0) }}
            placeholder="O que você quer fazer? Ex.: nova conta, cliente, relatório…"
            className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
            aria-label="Buscar tela ou roteiro"
          />
        </div>
        <ul ref={listaRef} className="max-h-80 overflow-y-auto p-2">
          {resultados.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-gray-500">Nada encontrado. Tente outra palavra, ou abra a Central de Ajuda.</li>
          )}
          {resultados.map((item, i) => (
            <li key={item.tipo + item.href + item.titulo} data-indice={i}>
              <button
                type="button"
                onMouseEnter={() => setSelecionado(i)}
                onClick={() => ir(item)}
                className={cn('flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left', i === selecionado && 'bg-emerald-50 dark:bg-emerald-900/20')}
              >
                {item.tipo === 'roteiro'
                  ? <ListChecks className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  : <Compass className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />}
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{item.titulo}</span>
                  <span className="block truncate text-xs text-gray-500">{item.detalhe}</span>
                </span>
                {i === selecionado && <CornerDownLeft className="mt-1 h-3.5 w-3.5 shrink-0 text-gray-400" />}
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
