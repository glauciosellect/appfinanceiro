import { gerarPixCopiaECola } from '@/lib/pix/br-code'

export interface ConfigPix { chave_pix: string; nome_recebedor: string; cidade: string }

// txid do Pix aceita só letras e números (até 25).
export function txidOrcamento(numero: string): string {
  const limpo = numero.replace(/[^A-Za-z0-9]/g, '').slice(0, 25)
  return limpo || '***'
}

// Código Pix "copia e cola" do orçamento. Devolve null se faltar chave, nome ou cidade, ou se o valor for inválido.
export function pixDoOrcamento(cfg: ConfigPix | null | undefined, valor: number, numero: string): string | null {
  if (!cfg || !cfg.chave_pix.trim() || !cfg.nome_recebedor.trim() || !cfg.cidade.trim()) return null
  if (!(valor > 0)) return null
  return gerarPixCopiaECola({
    chavePix: cfg.chave_pix.trim(),
    nomeRecebedor: cfg.nome_recebedor,
    cidade: cfg.cidade,
    valor: Math.round(valor * 100) / 100,
    identificador: txidOrcamento(numero),
  })
}
