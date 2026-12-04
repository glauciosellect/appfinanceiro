'use client'

import { useEffect, useMemo, useState } from 'react'
import { Loader2, Plus, Search, UserRound } from 'lucide-react'
import { FolhaCelular } from '@/components/orcamentos/folha-celular'
import { createCliente, getClientes } from '@/lib/supabase/clientes'
import { maskPhone } from '@/lib/masks'
import { useToast } from '@/components/ui/toast'
import type { Cliente } from '@/types'

// Escolher cliente na hora: lista com busca + cadastro rápido (só nome e telefone).
export function EscolherCliente({ aberta, userId, onFechar, onEscolhido }: {
  aberta: boolean
  userId: string
  onFechar: () => void
  onEscolhido: (cliente: Cliente) => void
}) {
  const { toast } = useToast()
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [carregando, setCarregando] = useState(false)
  const [busca, setBusca] = useState('')
  const [novo, setNovo] = useState(false)
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!aberta || !userId) return
    setCarregando(true)
    getClientes(userId)
      .then((l) => setClientes(l))
      .catch(() => toast('Não consegui carregar os clientes', 'error'))
      .finally(() => setCarregando(false))
    setBusca(''); setNovo(false); setNome(''); setTelefone('')
  }, [aberta, userId, toast])

  const lista = useMemo(() => {
    const b = busca.trim().toLowerCase()
    return b ? clientes.filter((c) => c.nome.toLowerCase().includes(b) || (c.telefone ?? '').includes(b)) : clientes
  }, [clientes, busca])

  async function salvarNovo() {
    if (nome.trim().length < 2) { toast('Digite o nome do cliente', 'error'); return }
    setSalvando(true)
    try {
      const c = await createCliente(userId, { nome: nome.trim(), telefone: telefone.trim() || undefined, tipo: 'pessoa_fisica' })
      onEscolhido(c)
    } catch {
      toast('Não consegui cadastrar o cliente', 'error')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <FolhaCelular aberta={aberta} titulo={novo ? 'Novo cliente' : 'Escolher cliente'} onFechar={onFechar}>
      {novo ? (
        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Nome</span>
            <input value={nome} onChange={(e) => setNome(e.target.value)} autoFocus placeholder="Ex.: João da Silva"
              className="mt-1 w-full h-12 px-3 rounded-xl border border-gray-200 text-base dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">WhatsApp / telefone</span>
            <input value={telefone} onChange={(e) => setTelefone(maskPhone(e.target.value))} inputMode="tel" placeholder="(00) 00000-0000"
              className="mt-1 w-full h-12 px-3 rounded-xl border border-gray-200 text-base dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" />
          </label>
          <button onClick={salvarNovo} disabled={salvando}
            className="w-full h-14 rounded-2xl bg-emerald-600 text-white font-bold text-base disabled:opacity-60 flex items-center justify-center gap-2">
            {salvando && <Loader2 className="h-5 w-5 animate-spin" />}Salvar e usar
          </button>
          <button onClick={() => setNovo(false)} className="w-full h-12 rounded-2xl text-gray-600 font-medium">Voltar à lista</button>
        </div>
      ) : (
        <div className="space-y-3">
          <button onClick={() => setNovo(true)}
            className="w-full h-14 rounded-2xl border-2 border-dashed border-emerald-400 text-emerald-700 font-bold flex items-center justify-center gap-2">
            <Plus className="h-5 w-5" />Cliente novo
          </button>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar cliente"
              className="w-full h-12 pl-10 pr-3 rounded-xl border border-gray-200 text-base dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" />
          </div>
          {carregando ? (
            <div className="flex justify-center py-8 text-gray-400"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : lista.length === 0 ? (
            <p className="text-center text-sm text-gray-500 py-6">Nenhum cliente. Toque em “Cliente novo”.</p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {lista.map((c) => (
                <li key={c.id}>
                  <button onClick={() => onEscolhido(c)} className="w-full text-left flex items-center gap-3 py-3 min-h-14 active:bg-gray-50 dark:active:bg-gray-800">
                    <span className="h-10 w-10 shrink-0 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center"><UserRound className="h-5 w-5" /></span>
                    <span className="min-w-0">
                      <span className="block font-medium text-gray-900 dark:text-gray-100 truncate">{c.nome}</span>
                      {c.telefone && <span className="block text-sm text-gray-500">{c.telefone}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </FolhaCelular>
  )
}
