'use client'

import { useEffect, useState } from 'react'
import { QrCode } from 'lucide-react'
import { getConfigPix, salvarConfigPix } from '@/lib/supabase/pedidos'
import { useToast } from '@/components/ui/toast'

// Chave Pix do dono, para o cliente pagar pelo link do orçamento (QR + copia e cola). Sem gateway e sem custo.
export function ConfigPix({ userId }: { userId: string }) {
  const { toast } = useToast()
  const [aberto, setAberto] = useState(false)
  const [chave, setChave] = useState('')
  const [nome, setNome] = useState('')
  const [cidade, setCidade] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [configurado, setConfigurado] = useState(false)

  useEffect(() => {
    if (!userId) return
    getConfigPix(userId).then((c) => {
      if (!c) return
      setChave(c.chave_pix); setNome(c.nome_recebedor); setCidade(c.cidade)
      setConfigurado(Boolean(c.chave_pix && c.nome_recebedor && c.cidade))
    })
  }, [userId])

  async function salvar() {
    setSalvando(true)
    try {
      await salvarConfigPix(userId, { chave_pix: chave.trim(), nome_recebedor: nome.trim(), cidade: cidade.trim() })
      setConfigurado(Boolean(chave.trim() && nome.trim() && cidade.trim()))
      toast('Pix salvo. O cliente já pode pagar pelo link.', 'success')
      setAberto(false)
    } catch {
      toast('Não consegui salvar o Pix', 'error')
    } finally {
      setSalvando(false)
    }
  }

  const campo = 'mt-1 w-full h-12 px-3 rounded-xl border border-gray-200 text-base bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100'
  return (
    <div className="rounded-2xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800">
      <button onClick={() => setAberto((a) => !a)} className="w-full flex items-center gap-3 px-4 min-h-14 text-left font-semibold text-gray-800 dark:text-gray-100">
        <QrCode className="h-5 w-5 text-emerald-600" />
        <span className="flex-1">Receber por Pix no orçamento</span>
        <span className={`text-xs font-bold ${configurado ? 'text-emerald-700' : 'text-amber-700'}`}>{configurado ? 'Ativo' : 'Configurar'}</span>
      </button>
      {aberto && (
        <div className="px-4 pb-4 space-y-3">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Chave Pix (CPF/CNPJ, e-mail, telefone ou aleatória)
            <input value={chave} onChange={(e) => setChave(e.target.value)} className={campo} />
          </label>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nome do recebedor
            <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={25} className={campo} />
          </label>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Cidade
            <input value={cidade} onChange={(e) => setCidade(e.target.value)} maxLength={15} className={campo} />
          </label>
          <p className="text-xs text-gray-500">O dinheiro cai direto na sua conta. O sistema só mostra o QR Code; a baixa no financeiro você confirma ao conferir o pagamento.</p>
          <button onClick={salvar} disabled={salvando || !chave.trim() || !nome.trim() || !cidade.trim()}
            className="w-full h-12 rounded-xl bg-emerald-600 text-white font-bold disabled:opacity-50">
            {salvando ? 'Salvando...' : 'Salvar Pix'}
          </button>
        </div>
      )}
    </div>
  )
}
