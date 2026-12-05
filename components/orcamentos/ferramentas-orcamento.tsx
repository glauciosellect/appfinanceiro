'use client'

import { useState } from 'react'
import { Wand2, Wrench } from 'lucide-react'
import { ModelosOficio } from '@/components/orcamentos/modelos-oficio'
import { AssistenteCftv } from '@/components/orcamentos/assistente-cftv'
import { AssistenteEletrica } from '@/components/orcamentos/assistente-eletrica'
import { AssistenteAr } from '@/components/orcamentos/assistente-ar'
import { LerProjetoPdf } from '@/components/orcamentos/ler-projeto-pdf'
import { AssistenteOficios } from '@/components/orcamentos/assistente-oficios'
import { ConfigPix } from '@/components/orcamentos/config-pix'
import { GerarCobranca } from '@/components/orcamentos/gerar-cobranca'
import type { NovoItem } from '@/components/orcamentos/adicionar-item'
import type { Pedido } from '@/types'

const VALIDADES: { valor: number | null; rotulo: string }[] = [
  { valor: 7, rotulo: '7 dias' }, { valor: 15, rotulo: '15 dias' }, { valor: 30, rotulo: '30 dias' }, { valor: null, rotulo: 'Sem validade' },
]

// Ferramentas de orçamento compartilhadas com o editor do PRO/PREMIUM: modelos por ofício, cálculos opcionais,
// validade e cobrança (sinal + parcelas) depois do aceite. O INTRO tem as mesmas peças na sua tela própria.
export function FerramentasOrcamento({ pedido, userId, onAdicionarLinhas, onValidade, onPedido }: {
  pedido: Pedido
  userId: string
  onAdicionarLinhas: (linhas: NovoItem[]) => Promise<void>
  onValidade: (dias: number | null) => void
  onPedido: (p: Pedido) => void
}) {
  const [aberta, setAberta] = useState<'modelos' | 'cftv' | 'eletrica' | 'ar' | 'oficios' | null>(null)
  const fechar = () => setAberta(null)
  const botao = 'h-11 px-4 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 flex items-center gap-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setAberta('modelos')} className={botao}><Wrench className="h-4 w-4" />Modelos por ofício</button>
        <button onClick={() => setAberta('cftv')} className={botao}><Wand2 className="h-4 w-4" />Calcular CFTV/alarme</button>
        <button onClick={() => setAberta('eletrica')} className={botao}><Wand2 className="h-4 w-4" />Calcular elétrica</button>
        <button onClick={() => setAberta('ar')} className={botao}><Wand2 className="h-4 w-4" />Calcular ar-condicionado</button>
        <button onClick={() => setAberta('oficios')} className={botao}><Wand2 className="h-4 w-4" />Calcular por área (pintura, gesso, alvenaria, serralheria)</button>
        <LerProjetoPdf userId={userId} onAdicionarLinhas={onAdicionarLinhas} />
      </div>
      <div>
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Validade do orçamento</span>
        <div className="mt-1 flex flex-wrap gap-2">
          {VALIDADES.map((v) => (
            <button key={String(v.valor)} onClick={() => onValidade(v.valor)}
              className={`h-10 px-4 rounded-xl border text-sm font-bold ${(pedido.validade_dias ?? null) === v.valor ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-gray-200 text-gray-600 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300'}`}>
              {v.rotulo}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-1">Depois desse prazo o cliente não consegue mais aceitar pelo link.</p>
      </div>
      <ConfigPix userId={userId} />
      <GerarCobranca pedido={pedido} userId={userId} aoGerar={onPedido} />
      <ModelosOficio aberta={aberta === 'modelos'} onFechar={fechar} onAdicionarLinhas={onAdicionarLinhas} />
      <AssistenteCftv aberta={aberta === 'cftv'} onFechar={fechar} onAdicionarLinhas={onAdicionarLinhas} />
      <AssistenteEletrica aberta={aberta === 'eletrica'} onFechar={fechar} onAdicionarLinhas={onAdicionarLinhas} />
      <AssistenteAr aberta={aberta === 'ar'} onFechar={fechar} onAdicionarLinhas={onAdicionarLinhas} />
      <AssistenteOficios aberta={aberta === 'oficios'} onFechar={fechar} onAdicionarLinhas={onAdicionarLinhas} />
    </div>
  )
}
