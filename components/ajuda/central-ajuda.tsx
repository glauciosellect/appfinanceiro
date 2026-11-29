'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { BookOpen, Compass, ListChecks, Search } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PALAVRAS } from '@/lib/ajuda/conteudo'
import type { VersaoAjuda } from '@/lib/ajuda/menu'
import { EVENTO_ABRIR_PALETA } from '@/components/ajuda/paleta'
import { normalizar, useConteudoAjuda } from '@/components/ajuda/use-conteudo'

export function CentralAjuda({ versao }: { versao: VersaoAjuda }) {
  const { ajudas, roteiros: todos } = useConteudoAjuda(versao)
  const [busca, setBusca] = useState('')
  const termos = normalizar(busca).split(/\s+/).filter(Boolean)

  const roteiros = useMemo(
    () => todos.filter((c) => {
      const t = normalizar([c.titulo, c.resumo, ...c.palavras, ...c.passos].join(' '))
      return termos.every((x) => t.includes(x))
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [busca, todos]
  )
  const telas = useMemo(
    () => Object.entries(ajudas).filter(([href, a]) => {
      const t = normalizar([a.titulo, a.oQueE, a.oQueFaz, ...(PALAVRAS[href] ?? [])].join(' '))
      return termos.every((x) => t.includes(x))
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [busca, ajudas]
  )

  const manual = versao === 'intro' ? null : '/tutorial'

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="space-y-3 pt-5">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder={versao === 'intro'
                ? 'O que você quer fazer? Ex.: abrir o caixa, registrar entrada, acerto com fornecedor…'
                : 'O que você quer fazer? Ex.: criar conta a receber, cadastrar cliente, enviar orçamento…'}
              className="pl-9"
              aria-label="Buscar na ajuda"
            />
          </div>
          <div className="flex flex-wrap gap-2 text-xs text-gray-500">
            <span>Atalhos:</span>
            <button type="button" className="underline" onClick={() => window.dispatchEvent(new Event(EVENTO_ABRIR_PALETA))}>
              Ctrl + K para ir direto a qualquer tela
            </button>
            <span>·</span>
            <span>Marque “Ativar tutorial” no menu lateral para ver o que cada botão faz</span>
          </div>
        </CardContent>
      </Card>

      <section className="space-y-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
          <ListChecks className="h-5 w-5 text-emerald-600" /> Como fazer
        </h2>
        {roteiros.length === 0 && <p className="text-sm text-gray-500">Nenhum roteiro encontrado para essa busca.</p>}
        <div className="space-y-2">
          {roteiros.map((c) => (
            <details key={c.id} className="group rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
              <summary className="cursor-pointer list-none">
                <span className="font-medium text-gray-900 dark:text-gray-100">{c.titulo}</span>
                <span className="block text-sm text-gray-500">{c.resumo}</span>
              </summary>
              <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-gray-700 dark:text-gray-300">
                {c.passos.map((p) => <li key={p}>{p}</li>)}
              </ol>
              <Button asChild size="sm" className="mt-3 bg-emerald-600 hover:bg-emerald-700">
                <Link href={c.href}>Abrir a tela</Link>
              </Button>
            </details>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
          <Compass className="h-5 w-5 text-emerald-600" /> O que é cada tela
        </h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {telas.map(([href, a]) => (
            <Link key={href} href={href} className="rounded-xl border border-gray-200 bg-white px-4 py-3 transition-colors hover:bg-emerald-50 dark:border-gray-800 dark:bg-gray-900 dark:hover:bg-emerald-900/20">
              <p className="font-medium text-gray-900 dark:text-gray-100">{a.titulo}</p>
              <p className="text-sm text-gray-500">{a.oQueFaz}</p>
            </Link>
          ))}
        </div>
      </section>

      {manual && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><BookOpen className="h-4 w-4" /> Manual completo</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-gray-700 dark:text-gray-300">
            O guia do zero ao uso diário está em{' '}
            <Link href={manual} className="underline">Tutorial</Link>
            {' '}no menu lateral.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
