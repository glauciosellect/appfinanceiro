'use client'

export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { FileSpreadsheet, FileArchive, Download } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

const RELATORIOS = [
  { tipo: 'notas', titulo: 'Relação de notas do mês', texto: 'NF-e, NFS-e e NFC-e autorizadas e canceladas: número, data, cliente, valor e chave.' },
  { tipo: 'vendas-servicos', titulo: 'Vendas e serviços do mês', texto: 'Vendas do PDV e serviços com NFS-e, com valor bruto, desconto e ISS.' },
  { tipo: 'livro-caixa', titulo: 'Livro caixa do mês', texto: 'Entradas e saídas realizadas por data, com o saldo acumulado.' },
]

function mesAtual() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export default function ContabilidadePage() {
  const [mes, setMes] = useState(mesAtual())

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Contabilidade</h1>
        <p className="text-sm text-gray-500 mt-1">
          Planilhas do mês para mandar ao seu contador. Elas abrem no Excel. Este material organiza os seus dados e não substitui a escrituração feita pelo contador.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <label className="text-sm font-medium">Mês</label>
        <Input type="month" className="w-44" value={mes} onChange={(e) => setMes(e.target.value)} />
      </div>

      {RELATORIOS.map((r) => (
        <Card key={r.tipo}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSpreadsheet className="h-5 w-5 text-green-600" />
              {r.titulo}
            </CardTitle>
            <p className="text-sm text-gray-500">{r.texto}</p>
          </CardHeader>
          <CardContent>
            <a
              href={`/api/contabilidade/relatorio?tipo=${r.tipo}&mes=${mes}`}
              className="inline-flex items-center gap-2 rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
            >
              <Download className="h-4 w-4" />
              Baixar planilha
            </a>
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileArchive className="h-5 w-5 text-green-600" />
            XMLs das notas do mês (ZIP)
          </CardTitle>
          <p className="text-sm text-gray-500">NF-e, NFS-e e NFC-e em pastas, com as canceladas à parte. Pode demorar um pouco quando há muitas notas.</p>
        </CardHeader>
        <CardContent>
          <a
            href={`/api/contabilidade/pacote?mes=${mes}`}
            className="inline-flex items-center gap-2 rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
          >
            <Download className="h-4 w-4" />
            Baixar ZIP
          </a>
        </CardContent>
      </Card>

      <p className="text-xs text-gray-400">Em breve: XMLs das notas de entrada, DRE em PDF e envio ao contador.</p>
    </div>
  )
}
