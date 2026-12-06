'use client'

import { useState, useEffect, useRef } from 'react'
import { normalizarCnaes, limparCnae, type CnaeEmpresa } from '@/lib/fiscal/cnae'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/toast'
import { CheckCircle2, AlertCircle, Loader2, FileKey, Zap, Receipt, Upload, FileText, Hash } from 'lucide-react'

interface FiscalConfig {
  habilita_nfse?: boolean
  habilita_nfe?: boolean
  contora_status?: string
  contora_erro?: string
  certificado_status?: string
  ativo?: boolean
  cnpj?: string
  numero_proximo_nfe?: number
  serie_nfe?: string
  numero_proximo_nfse?: number
  serie_nfse?: string
  logo_url?: string
  mostrar_logo?: boolean
  mostrar_cnpj?: boolean
  mostrar_endereco?: boolean
  mostrar_telefone?: boolean
  mostrar_email?: boolean
  nfse_im_no_cnc?: boolean
  nfse_aliquota_total_sn?: number | null
  cnaes?: unknown
}

export default function FiscalTab({ userId }: { userId: string }) {
  const [config, setConfig] = useState<FiscalConfig>({ habilita_nfse: true, habilita_nfe: false })
  const [perfilOk, setPerfilOk] = useState(false)
  const [loading, setLoading] = useState(true)
  const [ativando, setAtivando] = useState(false)
  const [enviandoCert, setEnviandoCert] = useState(false)
  const [numeroProximo, setNumeroProximo] = useState('')
  const [serieNfe, setSerieNfe] = useState('1')
  const [salvandoNum, setSalvandoNum] = useState(false)
  const [numeroProximoNfse, setNumeroProximoNfse] = useState('')
  const [serieNfse, setSerieNfse] = useState('RPS')
  const [salvandoNumNfse, setSalvandoNumNfse] = useState(false)
  const [senhaCert, setSenhaCert] = useState('')
  const [arquivoCert, setArquivoCert] = useState<File | null>(null)
  const [salvandoOrcamento, setSalvandoOrcamento] = useState(false)
  const [aliquotaTotalSn, setAliquotaTotalSn] = useState('')
  const [salvandoNfseDados, setSalvandoNfseDados] = useState(false)
  const [cnaes, setCnaes] = useState<CnaeEmpresa[]>([])
  const [novoCnae, setNovoCnae] = useState('')
  const [buscandoCnaes, setBuscandoCnaes] = useState(false)
  const [salvandoCnaes, setSalvandoCnaes] = useState(false)
  const certInputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()

  useEffect(() => {
    if (!userId) return
    Promise.all([
      createClient().from('fiscal_config').select('habilita_nfse,habilita_nfe,contora_status,contora_erro,certificado_status,ativo,cnpj,numero_proximo_nfe,serie_nfe,numero_proximo_nfse,serie_nfse,logo_url,mostrar_logo,mostrar_cnpj,mostrar_endereco,mostrar_telefone,mostrar_email,nfse_im_no_cnc,nfse_aliquota_total_sn,cnaes').eq('user_id', userId).single(),
      createClient().from('perfil_empresa').select('cnpj_cpf, razao_social').eq('user_id', userId).single(),
    ]).then(([{ data: fiscal }, { data: perfil }]) => {
      if (fiscal) {
        setConfig(fiscal as FiscalConfig)
        setNumeroProximo(String(fiscal.numero_proximo_nfe ?? 1))
        setSerieNfe(fiscal.serie_nfe ?? '1')
        setNumeroProximoNfse(String(fiscal.numero_proximo_nfse ?? 1))
        setSerieNfse(fiscal.serie_nfse ?? 'RPS')
        setAliquotaTotalSn(fiscal.nfse_aliquota_total_sn != null ? String(fiscal.nfse_aliquota_total_sn) : '')
        setCnaes(normalizarCnaes(fiscal.cnaes))
      }
      setPerfilOk(!!(perfil?.cnpj_cpf && perfil?.razao_social))
      setLoading(false)
    })
  }, [userId])

  async function handleSalvarOrcamentoConfig() {
    setSalvandoOrcamento(true)
    try {
      const { error } = await createClient().from('fiscal_config').update({
        logo_url: config.logo_url || null,
        mostrar_logo: config.mostrar_logo ?? true,
        mostrar_cnpj: config.mostrar_cnpj ?? true,
        mostrar_endereco: config.mostrar_endereco ?? true,
        mostrar_telefone: config.mostrar_telefone ?? true,
        mostrar_email: config.mostrar_email ?? true,
        updated_at: new Date().toISOString(),
      }).eq('user_id', userId)
      if (error) throw error
      toast('Configurações do orçamento salvas!', 'success')
    } catch {
      toast('Erro ao salvar configurações do orçamento', 'error')
    } finally {
      setSalvandoOrcamento(false)
    }
  }

  async function handleBuscarCnaes() {
    const digits = (config.cnpj ?? '').replace(/\D/g, '')
    if (digits.length !== 14) {
      toast('O CNPJ da empresa precisa estar ativo no fiscal para buscar os CNAEs', 'error')
      return
    }
    setBuscandoCnaes(true)
    try {
      const res = await fetch(`/api/cnpj/${digits}`)
      const json = await res.json() as { cnaes?: unknown; error?: string }
      if (!res.ok) { toast(json.error ?? 'Não foi possível consultar o CNPJ', 'error'); return }
      const lista = normalizarCnaes(json.cnaes)
      if (lista.length === 0) { toast('A consulta não devolveu CNAEs. Digite manualmente.', 'error'); return }
      setCnaes(lista)
      toast('CNAEs carregados. Confira e clique em Salvar.', 'success')
    } catch {
      toast('Erro ao consultar o CNPJ', 'error')
    } finally {
      setBuscandoCnaes(false)
    }
  }

  function handleAdicionarCnae() {
    const codigo = limparCnae(novoCnae)
    if (codigo.length !== 7) { toast('O CNAE tem 7 dígitos', 'error'); return }
    setCnaes(normalizarCnaes([...cnaes, { codigo, descricao: '', principal: false }]))
    setNovoCnae('')
  }

  async function handleSalvarCnaes() {
    setSalvandoCnaes(true)
    try {
      const { error } = await createClient().from('fiscal_config').update({
        cnaes: normalizarCnaes(cnaes),
        updated_at: new Date().toISOString(),
      }).eq('user_id', userId)
      if (error) throw error
      toast('CNAEs salvos!', 'success')
    } catch {
      toast('Erro ao salvar os CNAEs', 'error')
    } finally {
      setSalvandoCnaes(false)
    }
  }

  async function handleSalvarDadosNfse() {
    setSalvandoNfseDados(true)
    try {
      const taxa = aliquotaTotalSn.trim() === '' ? null : Number(aliquotaTotalSn.replace(',', '.'))
      if (taxa !== null && (!Number.isFinite(taxa) || taxa < 0 || taxa > 100)) {
        toast('Informe um percentual entre 0 e 100', 'error')
        return
      }
      const { error } = await createClient().from('fiscal_config').update({
        nfse_im_no_cnc: config.nfse_im_no_cnc === true,
        nfse_aliquota_total_sn: taxa,
        updated_at: new Date().toISOString(),
      }).eq('user_id', userId)
      if (error) throw error
      // Reenvia o cadastro da empresa para a Contora com os novos dados.
      const res = await fetch('/api/fiscal/ativar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ habilita_nfse: config.habilita_nfse, habilita_nfe: config.habilita_nfe }),
      })
      const json = await res.json() as { ok?: boolean; contora_erro?: string; error?: string }
      if (!res.ok || !json.ok) {
        toast(json.contora_erro ?? json.error ?? 'Salvo, mas a Contora recusou o cadastro', 'error')
        return
      }
      toast('Dados da NFS-e salvos e enviados à Contora!', 'success')
    } catch {
      toast('Erro ao salvar os dados da NFS-e', 'error')
    } finally {
      setSalvandoNfseDados(false)
    }
  }

  async function handleAtivar() {
    setAtivando(true)
    try {
      const res = await fetch('/api/fiscal/ativar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          habilita_nfse: config.habilita_nfse,
          habilita_nfe: config.habilita_nfe,
        }),
      })
      const json = await res.json() as { ok?: boolean; error?: string; contora_erro?: string }
      if (json.ok) {
        toast('Módulo fiscal ativado com sucesso!', 'success')
        setConfig(c => ({ ...c, contora_status: 'cadastrado', ativo: true }))
      } else {
        toast(json.contora_erro ?? json.error ?? 'Erro ao ativar', 'error')
        setConfig(c => ({ ...c, contora_status: 'erro' }))
      }
    } catch {
      toast('Erro de conexão', 'error')
    } finally {
      setAtivando(false)
    }
  }

  async function handleEnviarCertificado() {
    if (!arquivoCert || !senhaCert) {
      toast('Selecione o arquivo .pfx e informe a senha', 'error')
      return
    }
    setEnviandoCert(true)
    try {
      const form = new FormData()
      form.append('certificado', arquivoCert)
      form.append('senha', senhaCert)
      const res = await fetch('/api/fiscal/certificado', { method: 'POST', body: form })
      const json = await res.json() as { ok?: boolean; error?: string }
      if (json.ok) {
        toast('Certificado enviado com sucesso!', 'success')
        setConfig(c => ({ ...c, certificado_status: 'enviado' }))
        setArquivoCert(null)
        setSenhaCert('')
      } else {
        toast(json.error ?? 'Erro ao enviar certificado', 'error')
      }
    } catch {
      toast('Erro de conexão', 'error')
    } finally {
      setEnviandoCert(false)
    }
  }

  async function handleSalvarNumeracao() {
    const num = parseInt(numeroProximo)
    if (!num || num < 1) { toast('Informe um número válido (mínimo 1)', 'error'); return }
    setSalvandoNum(true)
    try {
      const res = await fetch('/api/fiscal/numeracao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ numero_proximo_nfe: num, serie_nfe: serieNfe }),
      })
      const json = await res.json() as { ok?: boolean; error?: string; aviso?: string }
      if (json.ok) {
        toast(json.aviso ?? 'Numeração da NF-e salva com sucesso!', 'success')
        setConfig(c => ({ ...c, numero_proximo_nfe: num, serie_nfe: serieNfe }))
      } else {
        toast(json.error ?? 'Erro ao salvar numeração', 'error')
      }
    } catch {
      toast('Erro de conexão', 'error')
    } finally {
      setSalvandoNum(false)
    }
  }

  async function handleSalvarNumeracaoNfse() {
    const num = parseInt(numeroProximoNfse)
    if (!num || num < 1) { toast('Informe um número válido (mínimo 1)', 'error'); return }
    setSalvandoNumNfse(true)
    try {
      const res = await fetch('/api/fiscal/numeracao-nfse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ numero_proximo_nfse: num, serie_nfse: serieNfse }),
      })
      const json = await res.json() as { ok?: boolean; error?: string }
      if (json.ok) {
        toast('Numeração da NFS-e salva com sucesso!', 'success')
        setConfig(c => ({ ...c, numero_proximo_nfse: num, serie_nfse: serieNfse }))
      } else {
        toast(json.error ?? 'Erro ao salvar numeração', 'error')
      }
    } catch {
      toast('Erro de conexão', 'error')
    } finally {
      setSalvandoNumNfse(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-gray-400">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />Carregando...
      </div>
    )
  }

  const isAtivo = config.contora_status === 'cadastrado' || config.ativo
  const certEnviado = config.certificado_status === 'enviado'

  return (
    <div className="space-y-6">

      {/* Status */}
      {isAtivo ? (
        <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl">
          <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
          <div>
            <p className="font-semibold text-green-800 text-sm">Módulo fiscal ativo</p>
            <p className="text-green-700 text-xs">
              {config.habilita_nfse && 'NFS-e habilitada'}
              {config.habilita_nfse && config.habilita_nfe && ' · '}
              {config.habilita_nfe && 'NF-e habilitada'}
            </p>
          </div>
        </div>
      ) : config.contora_status === 'erro' ? (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
          <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
          <div>
            <p className="font-semibold text-red-800 text-sm">Erro no cadastro fiscal</p>
            <p className="text-red-700 text-xs">{config.contora_erro}</p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
          <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
          <div>
            <p className="text-amber-800 text-sm font-medium">Módulo fiscal inativo</p>
            <p className="text-amber-700 text-xs">
              {perfilOk
                ? 'Selecione os tipos de nota abaixo e clique em Ativar.'
                : 'Preencha primeiro os dados de Perfil (CNPJ e Razão Social são obrigatórios).'}
            </p>
          </div>
        </div>
      )}

      {/* Tipos de nota */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Receipt className="h-5 w-5 text-blue-600" />
            Tipos de Nota Fiscal
          </CardTitle>
          <p className="text-sm text-gray-500">Os dados da empresa são lidos automaticamente do seu Perfil.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* NFS-e */}
          <div
            onClick={() => setConfig(c => ({ ...c, habilita_nfse: !c.habilita_nfse }))}
            className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer select-none transition-all ${
              config.habilita_nfse ? 'border-green-400 bg-green-50' : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className={`w-11 h-6 rounded-full transition-colors shrink-0 ${config.habilita_nfse ? 'bg-green-500' : 'bg-gray-300'}`}>
              <div className={`w-5 h-5 bg-white rounded-full shadow mt-0.5 transition-transform ${config.habilita_nfse ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </div>
            <div>
              <p className="font-medium text-sm text-gray-800">NFS-e — Nota Fiscal de Serviços Eletrônica</p>
              <p className="text-xs text-gray-500">Para empresas prestadoras de serviço. Não exige certificado digital.</p>
            </div>
          </div>

          {/* NF-e */}
          <div
            onClick={() => setConfig(c => ({ ...c, habilita_nfe: !c.habilita_nfe }))}
            className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer select-none transition-all ${
              config.habilita_nfe ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className={`w-11 h-6 rounded-full transition-colors shrink-0 ${config.habilita_nfe ? 'bg-blue-500' : 'bg-gray-300'}`}>
              <div className={`w-5 h-5 bg-white rounded-full shadow mt-0.5 transition-transform ${config.habilita_nfe ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </div>
            <div>
              <p className="font-medium text-sm text-gray-800">NF-e — Nota Fiscal de Produtos</p>
              <p className="text-xs text-gray-500">Para comércio e indústria. Requer certificado digital A1 (.pfx).</p>
            </div>
          </div>

          {/* Botão ativar */}
          <div className="flex justify-end pt-2">
            <Button
              className="bg-green-600 hover:bg-green-700 text-white gap-2"
              onClick={handleAtivar}
              disabled={ativando || !perfilOk || (!config.habilita_nfse && !config.habilita_nfe)}
            >
              {ativando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
              {isAtivo ? 'Atualizar Configuração' : 'Ativar Emissão Fiscal'}
            </Button>
          </div>
          {!perfilOk && (
            <p className="text-xs text-red-500 text-right">Preencha o CNPJ e Razão Social na aba Perfil primeiro.</p>
          )}
        </CardContent>
      </Card>

      {/* CNAEs da empresa */}
      {config.habilita_nfse && isAtivo && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-5 w-5 text-green-600" />
              CNAEs da empresa
            </CardTitle>
            <p className="text-sm text-gray-500">
              Atividades registradas no CNPJ. A nota usa o CNAE principal; se houver mais de um, você escolhe na emissão.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {cnaes.length === 0 && <p className="text-sm text-gray-500">Nenhum CNAE cadastrado ainda.</p>}
            {cnaes.map(c => (
              <div key={c.codigo} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="cnae-principal"
                  checked={c.principal}
                  onChange={() => setCnaes(cnaes.map(x => ({ ...x, principal: x.codigo === c.codigo })))}
                  title="Principal"
                />
                <span className="font-mono">{c.codigo}</span>
                <span className="flex-1 text-gray-600">{c.descricao}{c.principal ? ' (principal)' : ''}</span>
                <button type="button" className="text-xs text-red-600" onClick={() => setCnaes(normalizarCnaes(cnaes.filter(x => x.codigo !== c.codigo)))}>Remover</button>
              </div>
            ))}
            <div className="flex items-center gap-2">
              <Input
                className="w-32"
                inputMode="numeric"
                maxLength={7}
                placeholder="0000000"
                value={novoCnae}
                onChange={e => setNovoCnae(e.target.value.replace(/\D/g, '').slice(0, 7))}
              />
              <Button type="button" variant="outline" onClick={handleAdicionarCnae}>Adicionar</Button>
              <Button type="button" variant="outline" onClick={handleBuscarCnaes} disabled={buscandoCnaes}>
                {buscandoCnaes ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Buscar pelo CNPJ
              </Button>
            </div>
            <Button
              className="w-full gap-2 bg-green-600 hover:bg-green-700 text-white"
              onClick={handleSalvarCnaes}
              disabled={salvandoCnaes}
            >
              {salvandoCnaes ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Salvar CNAEs
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Dados fiscais da NFS-e (padrão nacional) */}
      {config.habilita_nfse && isAtivo && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-5 w-5 text-green-600" />
              Dados fiscais da NFS-e
            </CardTitle>
            <p className="text-sm text-gray-500">
              Dois dados que o Emissor Nacional confere e que mais causam rejeição.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>A prefeitura tem a sua inscrição municipal no CNC NFS-e?</Label>
              <select
                className="mt-1 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm"
                value={config.nfse_im_no_cnc ? 'sim' : 'nao'}
                onChange={e => setConfig(c => ({ ...c, nfse_im_no_cnc: e.target.value === 'sim' }))}
              >
                <option value="nao">Não (a inscrição municipal não vai na nota)</option>
                <option value="sim">Sim (a inscrição municipal vai na nota)</option>
              </select>
              <p className="text-xs text-gray-400 mt-1">
                Na dúvida, deixe em Não. Se marcar Sim sem estar no CNC, a nota volta com erro E0120.
              </p>
            </div>
            <div>
              <Label>Percentual total de tributos do Simples Nacional (%)</Label>
              <Input
                inputMode="decimal"
                placeholder="Ex: 6"
                value={aliquotaTotalSn}
                onChange={e => setAliquotaTotalSn(e.target.value)}
              />
              <p className="text-xs text-gray-400 mt-1">
                Só para quem é do Simples (ME/EPP): é a carga total da sua faixa no mês, não a alíquota de ISS. Confira no extrato do Simples (PGDAS-D).
              </p>
            </div>
            <Button
              className="w-full gap-2 bg-green-600 hover:bg-green-700 text-white"
              onClick={handleSalvarDadosNfse}
              disabled={salvandoNfseDados}
            >
              {salvandoNfseDados ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Salvar e enviar à Contora
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Numeração NFS-e — só aparece se NFS-e estiver habilitada e módulo ativo */}
      {config.habilita_nfse && isAtivo && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Hash className="h-5 w-5 text-green-600" />
              Numeração da NFS-e
            </CardTitle>
            <p className="text-sm text-gray-500">
              Configure o próximo número do RPS. Se veio de outro sistema, informe o número seguinte ao último emitido.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-[2fr_1fr] gap-3">
              <div>
                <Label>Próximo número do RPS</Label>
                <Input
                  type="number"
                  min={1}
                  placeholder="Ex: 239"
                  value={numeroProximoNfse}
                  onChange={e => setNumeroProximoNfse(e.target.value)}
                />
                <p className="text-xs text-gray-400 mt-1">
                  Último número emitido + 1
                </p>
              </div>
              <div>
                <Label>Série</Label>
                <Input
                  placeholder="Ex: RPS"
                  value={serieNfse}
                  onChange={e => setSerieNfse(e.target.value)}
                />
              </div>
            </div>
            {config.numero_proximo_nfse && (
              <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded-lg">
                <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                <p className="text-xs text-green-700">
                  Configuração atual: Nº <strong>{config.numero_proximo_nfse}</strong> / Série <strong>{config.serie_nfse ?? 'RPS'}</strong>
                </p>
              </div>
            )}
            <Button
              className="w-full gap-2 bg-green-600 hover:bg-green-700 text-white"
              onClick={handleSalvarNumeracaoNfse}
              disabled={salvandoNumNfse || !numeroProximoNfse}
            >
              {salvandoNumNfse ? <Loader2 className="h-4 w-4 animate-spin" /> : <Hash className="h-4 w-4" />}
              Salvar numeração da NFS-e
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Numeração NF-e — só aparece se NF-e estiver habilitada e módulo ativo */}
      {config.habilita_nfe && isAtivo && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Hash className="h-5 w-5 text-blue-600" />
              Numeração da NF-e
            </CardTitle>
            <p className="text-sm text-gray-500">
              Configure o próximo número da nota. Se veio de outro sistema, informe o número seguinte ao último emitido.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-[2fr_1fr] gap-3">
              <div>
                <Label>Próximo número da NF-e</Label>
                <Input
                  type="number"
                  min={1}
                  placeholder="Ex: 109"
                  value={numeroProximo}
                  onChange={e => setNumeroProximo(e.target.value)}
                />
                <p className="text-xs text-gray-400 mt-1">
                  Último número do sistema anterior + 1
                </p>
              </div>
              <div>
                <Label>Série</Label>
                <Input
                  placeholder="Ex: 1"
                  value={serieNfe}
                  onChange={e => setSerieNfe(e.target.value)}
                />
              </div>
            </div>
            {config.numero_proximo_nfe && (
              <div className="flex items-center gap-2 p-2 bg-blue-50 border border-blue-200 rounded-lg">
                <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0" />
                <p className="text-xs text-blue-700">
                  Configuração atual: Nº <strong>{config.numero_proximo_nfe}</strong> / Série <strong>{config.serie_nfe ?? '1'}</strong>
                </p>
              </div>
            )}
            <Button
              className="w-full gap-2 bg-blue-600 hover:bg-blue-700 text-white"
              onClick={handleSalvarNumeracao}
              disabled={salvandoNum || !numeroProximo}
            >
              {salvandoNum ? <Loader2 className="h-4 w-4 animate-spin" /> : <Hash className="h-4 w-4" />}
              Salvar numeração da NF-e
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Certificado Digital — só aparece se NF-e estiver habilitada */}
      {config.habilita_nfe && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileKey className="h-5 w-5 text-purple-600" />
              Certificado Digital A1
            </CardTitle>
            <p className="text-sm text-gray-500">Necessário para emitir NF-e. Formato .pfx ou .p12.</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {certEnviado ? (
              <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                <div>
                  <p className="text-sm text-green-800 font-medium">Certificado ativo</p>
                  <p className="text-xs text-green-700">Seu certificado está registrado e válido.</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                <p className="text-sm text-amber-800">Nenhum certificado enviado. Necessário para emitir NF-e.</p>
              </div>
            )}

            <div
              className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center cursor-pointer hover:border-purple-400 hover:bg-purple-50 transition-colors"
              onClick={() => certInputRef.current?.click()}
            >
              {arquivoCert ? (
                <div className="flex items-center justify-center gap-2">
                  <FileText className="h-5 w-5 text-purple-600" />
                  <p className="text-sm font-medium text-purple-700">{arquivoCert.name}</p>
                </div>
              ) : (
                <>
                  <Upload className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-400">Clique para selecionar o arquivo .pfx</p>
                </>
              )}
              <input
                ref={certInputRef}
                type="file"
                accept=".pfx,.p12"
                className="hidden"
                onChange={e => setArquivoCert(e.target.files?.[0] ?? null)}
              />
            </div>

            <div>
              <Label>Senha do Certificado</Label>
              <Input
                type="password"
                placeholder="Senha do arquivo .pfx"
                value={senhaCert}
                onChange={e => setSenhaCert(e.target.value)}
              />
            </div>

            <Button
              className="w-full gap-2"
              onClick={handleEnviarCertificado}
              disabled={enviandoCert || !arquivoCert || !senhaCert}
            >
              {enviandoCert ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {certEnviado ? 'Substituir Certificado' : 'Enviar Certificado'}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Orçamento (PDF) — logo + toggles de visibilidade */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-5 w-5 text-indigo-600" />
            Orçamento (PDF)
          </CardTitle>
          <p className="text-sm text-gray-500">Controle o que aparece no cabeçalho do PDF de orçamento enviado ao cliente.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>URL da Logo</Label>
            <Input
              placeholder="https://exemplo.com/logo.png"
              value={config.logo_url ?? ''}
              onChange={e => setConfig(c => ({ ...c, logo_url: e.target.value }))}
            />
            <p className="text-xs text-gray-400 mt-1">Cole o link de uma imagem já hospedada (PNG, JPG ou SVG).</p>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-700">Mostrar no Orçamento</p>
            {([
              ['mostrar_logo', 'Logo'],
              ['mostrar_cnpj', 'CNPJ'],
              ['mostrar_endereco', 'Endereço'],
              ['mostrar_telefone', 'Telefone'],
              ['mostrar_email', 'E-mail'],
            ] as const).map(([campo, label]) => (
              <div
                key={campo}
                onClick={() => setConfig(c => ({ ...c, [campo]: !(c[campo] ?? true) }))}
                className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer select-none transition-all ${
                  (config[campo] ?? true) ? 'border-indigo-400 bg-indigo-50' : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className={`w-11 h-6 rounded-full transition-colors shrink-0 ${(config[campo] ?? true) ? 'bg-indigo-500' : 'bg-gray-300'}`}>
                  <div className={`w-5 h-5 bg-white rounded-full shadow mt-0.5 transition-transform ${(config[campo] ?? true) ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </div>
                <p className="font-medium text-sm text-gray-800">{label}</p>
              </div>
            ))}
          </div>

          <Button
            className="w-full gap-2 bg-indigo-600 hover:bg-indigo-700 text-white"
            onClick={handleSalvarOrcamentoConfig}
            disabled={salvandoOrcamento}
          >
            {salvandoOrcamento ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            Salvar configurações do orçamento
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
