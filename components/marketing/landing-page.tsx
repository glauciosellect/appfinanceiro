import Link from 'next/link'
import Image from 'next/image'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  FileSignature,
  MessageCircle,
  Minus,
  QrCode,
  Receipt,
  Send,
  ShoppingCart,
  Store,
  Wrench,
  HardHat,
  Briefcase,
} from 'lucide-react'
import { BotaoTesteGratis } from '@/components/marketing/escolha-versao'
import { AVISO_PDV_CURTO } from '@/lib/pdv/aviso'
import {
  NOTA_TABELA,
  TABELA_VERSOES,
  VERSOES_LANDING,
  type Celula,
  type PlanoId,
} from '@/lib/marketing/versoes'

/* WhatsApp (número já usado na landing anterior; confirmar que é o do SyncroMoney). */
const WHATSAPP_NUMBER = '5532982022232'
export function waLink(message: string) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}

/* Imagens da Helena. Enquanto forem null, a landing mostra um quadro provisório.
   Quando as imagens existirem em /public/landing/, basta preencher aqui (com alt). */
const IMAGENS_HELENA: {
  cliente: { src: string; alt: string } | null
  orcamentos: { src: string; alt: string } | null
} = { cliente: null, orcamentos: null }

const registro = (plano: PlanoId) => `/register?plano=${plano}`

const BTN_VERDE =
  'inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#059669] px-6 text-base font-bold text-white shadow-sm transition-colors hover:bg-[#047857]'
const BTN_BORDA =
  'inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#D1D5DB] bg-white px-6 text-base font-semibold text-[#111827] transition-colors hover:border-[#059669] hover:text-[#059669]'

function Eyebrow({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
        dark ? 'bg-white/10 text-[#34D399]' : 'bg-[#ECFDF5] text-[#047857]'
      }`}
    >
      {children}
    </span>
  )
}

function Titulo({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <h2 className={`text-3xl font-black leading-tight tracking-tight text-[#111827] sm:text-4xl lg:text-5xl ${className}`}>
      {children}
    </h2>
  )
}

function ImagemHelena({
  imagem,
  legenda,
}: {
  imagem: { src: string; alt: string } | null
  legenda: string
}) {
  if (imagem) {
    return (
      <Image
        src={imagem.src}
        alt={imagem.alt}
        width={1920}
        height={1080}
        className="h-auto w-full rounded-2xl object-cover shadow-xl"
      />
    )
  }
  return (
    <div
      role="img"
      aria-label={legenda}
      className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#A7F3D0] bg-gradient-to-br from-[#ECFDF5] to-white p-6 text-center"
    >
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#059669] text-2xl font-black text-white">H</span>
      <span className="text-sm font-semibold text-[#047857]">Helena, assistente do SyncroMoney</span>
      <span className="max-w-xs text-xs text-[#6B7280]">{legenda}</span>
    </div>
  )
}

function CelulaTabela({ valor }: { valor: Celula }) {
  if (valor === true) return <Check aria-label="Tem" className="mx-auto h-5 w-5 text-[#059669]" strokeWidth={3} />
  if (valor === false) return <Minus aria-label="Não tem" className="mx-auto h-4 w-4 text-[#D1D5DB]" />
  return <span className="text-xs font-semibold text-[#374151]">{valor}</span>
}

function AvisoPdv({ className = '' }: { className?: string }) {
  return (
    <div role="note" className={`flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 ${className}`}>
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
      <p>
        <strong>PDV não fiscal.</strong> {AVISO_PDV_CURTO} Para emitir cupom fiscal (NFC-e), use o PREMIUM.
      </p>
    </div>
  )
}

const FAQ = [
  {
    p: 'Posso trocar de versão depois?',
    r: 'O SyncroMoney foi pensado para você crescer: comece pelo INTRO e, quando precisar de mais, escolha o PRO ou o PREMIUM. Se tiver dúvida sobre como trocar, fale com a gente no WhatsApp.',
  },
  { p: 'Preciso de cartão para testar?', r: 'Não. São 14 dias grátis, sem cartão, em qualquer versão.' },
  {
    p: 'O PDV emite nota fiscal?',
    r: 'No INTRO e no PRO, não: o PDV é só para o seu controle interno, não emite cupom nem nota fiscal e não faz escrituração contábil. No PREMIUM, o PDV emite a NFC-e (cupom fiscal), que ainda está em validação com clientes reais.',
  },
  {
    p: 'Que notas fiscais o PREMIUM emite?',
    r: 'NF-e (produtos), NFC-e (cupom fiscal no PDV) e NFS-e (serviços), todas para MEI e Simples Nacional. A NFS-e e a NFC-e estão em validação com clientes reais.',
  },
  { p: 'Serve para MEI e Simples Nacional?', r: 'Sim. O SyncroMoney atende MEI e Simples Nacional.' },
  { p: 'Preciso de certificado digital?', r: 'Para emitir notas fiscais, sim (certificado A1 da sua empresa). Para o resto do sistema, não.' },
  { p: 'O cliente precisa instalar algo para aprovar o orçamento?', r: 'Não. Ele abre o link no celular, confere e assina com o dedo.' },
  { p: 'Funciona sem internet?', r: 'Não. O SyncroMoney precisa de internet.' },
  {
    p: 'O SyncroMoney substitui o meu contador?',
    r: 'Não. Os relatórios e o DRE são gerenciais, para você tomar decisões, e não são documentos contábeis. Continue contando com o seu contador para as obrigações da empresa.',
  },
]

export function LandingPageContent() {
  return (
    <>
      {/* 1. HERO */}
      <section className="bg-gradient-to-b from-[#ECFDF5] via-white to-white">
        <div className="mx-auto max-w-6xl px-5 py-16 text-center sm:py-24">
          <Eyebrow>14 dias grátis · sem cartão</Eyebrow>
          <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-black leading-[1.05] tracking-tight text-[#111827] sm:text-6xl">
            Um sistema. Três versões. <span className="text-[#059669]">Você escolhe a sua.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-[#374151]">
            O SyncroMoney organiza o dinheiro, os orçamentos e as vendas do seu negócio. Comece pelo INTRO e cresça para o PRO ou o PREMIUM quando precisar.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <BotaoTesteGratis size="lg" className={BTN_VERDE}>
              Começar 14 dias grátis
            </BotaoTesteGratis>
            <a href="#comparar" className={BTN_BORDA}>
              Ver qual versão serve para mim
            </a>
          </div>
          <p className="mt-4 text-sm text-[#6B7280]">Sem cartão de crédito · Cancele quando quiser</p>

          <div className="mx-auto mt-12 grid max-w-4xl gap-4 text-left sm:grid-cols-3">
            {[
              { n: 'INTRO', t: 'Organiza o dia a dia e faz orçamento', c: 'border-[#A7F3D0]' },
              { n: 'PRO', t: 'Gestão financeira completa', c: 'border-[#BFDBFE]' },
              { n: 'PREMIUM', t: 'Tudo, com PDV fiscal e notas fiscais', c: 'border-[#111827]' },
            ].map((v) => (
              <a key={v.n} href="#versoes" className={`rounded-2xl border-2 ${v.c} bg-white p-5 shadow-sm transition-shadow hover:shadow-md`}>
                <p className="text-sm font-black tracking-wider text-[#111827]">{v.n}</p>
                <p className="mt-1 text-sm text-[#374151]">{v.t}</p>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* 2. HELENA COM O CLIENTE */}
      <section id="helena" className="bg-[#F0FDF4]">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 sm:py-24 lg:grid-cols-2">
          <div>
            <Eyebrow>Conheça a Helena</Eyebrow>
            <Titulo className="mt-4">A gente explica do seu jeito.</Titulo>
            <p className="mt-5 text-lg leading-relaxed text-[#374151]">
              A Helena é a nossa assistente. Ela conversa com você como conversaria com um cliente: sem termos difíceis, mostrando o que você precisa fazer e o que o sistema faz sozinho.
            </p>
            <ul className="mt-6 space-y-3 text-base font-medium text-[#111827]">
              {['Você lança, o sistema organiza.', 'Você manda o orçamento, o cliente aprova no celular.', 'Você vê quanto entrou e quanto sobrou.'].map((t) => (
                <li key={t} className="flex items-start gap-3">
                  <Check className="mt-1 h-5 w-5 shrink-0 text-[#059669]" strokeWidth={3} />
                  {t}
                </li>
              ))}
            </ul>
            <a
              href={waLink('Olá! Quero conhecer o SyncroMoney.')}
              target="_blank"
              rel="noopener noreferrer"
              className={`${BTN_VERDE} mt-8`}
            >
              <MessageCircle className="h-5 w-5" /> Falar no WhatsApp
            </a>
          </div>
          <ImagemHelena imagem={IMAGENS_HELENA.cliente} legenda="Imagem da Helena atendendo um cliente (a ser incluída)." />
        </div>
      </section>

      {/* 3. AS 3 VERSÕES */}
      <section id="versoes" className="bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <Eyebrow>As versões</Eyebrow>
            <Titulo className="mt-4">Comece pequeno. Cresça sem trocar de sistema.</Titulo>
            <p className="mt-4 text-lg text-[#374151]">Cada versão foi pensada para uma necessidade. Da menor para a maior:</p>
          </div>
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {VERSOES_LANDING.map((v) => {
              const premium = v.id === 'premium'
              return (
                <article
                  key={v.id}
                  className={`flex flex-col rounded-2xl border-2 p-7 ${
                    premium ? 'border-[#111827] bg-[#111827] text-white' : 'border-[#E5E7EB] bg-white text-[#111827]'
                  }`}
                >
                  <p className={`text-sm font-black tracking-widest ${premium ? 'text-[#34D399]' : 'text-[#059669]'}`}>{v.nome}</p>
                  <p className="mt-2 text-3xl font-black">
                    {v.preco}
                    <span className={`text-base font-medium ${premium ? 'text-gray-300' : 'text-[#6B7280]'}`}>/mês</span>
                  </p>
                  <p className="mt-3 text-lg font-bold">{v.para}</p>
                  <p className={`mt-1 text-sm ${premium ? 'text-gray-300' : 'text-[#6B7280]'}`}>{v.resumo}</p>
                  <ul className="mt-5 flex-1 space-y-3">
                    {v.itens.map((i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" strokeWidth={3} />
                        <span>{i}</span>
                      </li>
                    ))}
                  </ul>
                  {v.aviso && (
                    <p className={`mt-5 rounded-lg px-3 py-2 text-xs font-medium ${premium ? 'bg-white/10 text-gray-200' : 'bg-amber-50 text-amber-900'}`}>
                      {v.aviso}
                    </p>
                  )}
                  <Link href={registro(v.id)} className={`${premium ? 'bg-[#059669] hover:bg-[#047857] text-white' : 'bg-[#111827] hover:bg-black text-white'} mt-6 inline-flex h-12 items-center justify-center rounded-xl text-base font-bold transition-colors`}>
                    Começar 14 dias grátis
                  </Link>
                  <a href="#comparar" className={`mt-3 text-center text-sm font-semibold ${premium ? 'text-[#34D399]' : 'text-[#2563EB]'} hover:underline`}>
                    Ver tudo na tabela
                  </a>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* 4. ORÇAMENTOS (bloco-slide da Helena) */}
      <section id="orcamentos" className="bg-[#EFF6FF]">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div className="order-2 lg:order-1">
              <ImagemHelena imagem={IMAGENS_HELENA.orcamentos} legenda="Imagem da Helena apresentando o slide de Orçamentos (a ser incluída)." />
            </div>
            <div className="order-1 lg:order-2">
              <span className="inline-block rounded-full bg-[#DBEAFE] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">O diferencial</span>
              <Titulo className="mt-4">Orçamento que vira venda, cobrança e agenda.</Titulo>
              <p className="mt-5 text-lg leading-relaxed text-[#374151]">
                Monte o orçamento no celular, na frente do cliente. Ele aprova assinando com o dedo, paga o sinal por Pix e o serviço já fica anotado.
              </p>
            </div>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { i: Wrench, t: 'Modelos por ofício', d: 'Eletricista, CFTV e alarme, ar-condicionado, gesseiro, serralheiro, pintor, pedreiro, vidraceiro e encanador.' },
              { i: FileSignature, t: 'PDF com a sua logo', d: 'Envio por link ou WhatsApp, com validade e aceite online.' },
              { i: QrCode, t: 'Pix com QR Code', d: 'Sinal e parcelas viram conta a receber automaticamente.' },
              { i: Send, t: 'Aviso para você', d: 'Você sabe quando o cliente abre, aprova ou recusa.' },
              { i: Receipt, t: 'Lucro e margem', d: 'Aviso de prejuízo antes de enviar. Lista de compras do orçamento.' },
              { i: ShoppingCart, t: 'Ordem de serviço e recibo', d: 'Do orçamento aprovado ao recibo para o cliente.' },
            ].map(({ i: Icon, t, d }) => (
              <div key={t} className="rounded-2xl border border-[#BFDBFE] bg-white p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DBEAFE] text-[#2563EB]"><Icon className="h-5 w-5" /></span>
                <p className="mt-3 font-bold text-[#111827]">{t}</p>
                <p className="mt-1 text-sm text-[#374151]">{d}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-sm text-[#6B7280]">Os cálculos opcionais são uma ajuda. Confira os valores antes de enviar ao cliente.</p>
          <BotaoTesteGratis size="lg" className={`${BTN_VERDE} mt-6`}>Testar orçamentos grátis por 14 dias</BotaoTesteGratis>
        </div>
      </section>

      {/* 5. TABELA COMPARATIVA */}
      <section id="comparar" className="bg-white">
        <div className="mx-auto max-w-5xl px-5 py-16 sm:py-24">
          <div className="text-center">
            <Titulo>Veja o que cada versão tem.</Titulo>
            <p className="mt-4 text-lg text-[#374151]">
              <Check className="mr-1 inline h-5 w-5 text-[#059669]" strokeWidth={3} /> significa que a versão tem a ferramenta.
            </p>
          </div>
          <div className="mt-10 overflow-x-auto rounded-2xl border border-[#E5E7EB]">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#F9FAFB]">
                  <th scope="col" className="sticky left-0 z-10 bg-[#F9FAFB] px-4 py-4 text-xs font-bold uppercase tracking-wider text-[#6B7280]">Ferramenta</th>
                  {VERSOES_LANDING.map((v) => (
                    <th key={v.id} scope="col" className="px-3 py-4 text-center">
                      <span className="block text-sm font-black tracking-wider text-[#111827]">{v.nome}</span>
                      <span className="block text-xs font-medium text-[#6B7280]">{v.preco}/mês</span>
                    </th>
                  ))}
                </tr>
              </thead>
              {TABELA_VERSOES.map((g) => (
                <tbody key={g.titulo}>
                  <tr>
                    <th colSpan={4} scope="colgroup" className="bg-[#ECFDF5] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#047857]">{g.titulo}</th>
                  </tr>
                  {g.linhas.map((l) => (
                    <tr key={l.nome} className="border-t border-[#F3F4F6]">
                      <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-3 text-left font-medium text-[#374151]">{l.nome}</th>
                      <td className="px-3 py-3 text-center"><CelulaTabela valor={l.intro} /></td>
                      <td className="px-3 py-3 text-center"><CelulaTabela valor={l.pro} /></td>
                      <td className="px-3 py-3 text-center"><CelulaTabela valor={l.premium} /></td>
                    </tr>
                  ))}
                </tbody>
              ))}
              <tfoot>
                <tr className="border-t border-[#E5E7EB] bg-[#F9FAFB]">
                  <td className="sticky left-0 bg-[#F9FAFB] px-4 py-4" />
                  {VERSOES_LANDING.map((v) => (
                    <td key={v.id} className="px-3 py-4 text-center">
                      <Link href={registro(v.id)} className="inline-flex h-10 items-center justify-center rounded-lg bg-[#059669] px-4 text-sm font-bold text-white hover:bg-[#047857]">Começar</Link>
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[#6B7280]">{NOTA_TABELA}</p>
        </div>
      </section>

      {/* 6. PREÇOS */}
      <section id="precos" className="bg-[#F9FAFB]">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
          <div className="text-center">
            <Titulo>Preço simples. Sem fidelidade.</Titulo>
            <p className="mt-4 text-lg text-[#374151]">Pagamento mensal. 14 dias grátis em qualquer versão, sem cartão para testar.</p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {VERSOES_LANDING.map((v) => (
              <div key={v.id} className="rounded-2xl border border-[#E5E7EB] bg-white p-7 text-center shadow-sm">
                <p className="text-sm font-black tracking-widest text-[#059669]">{v.nome}</p>
                <p className="mt-3 text-4xl font-black text-[#111827]">{v.preco}</p>
                <p className="text-sm text-[#6B7280]">por mês</p>
                <p className="mt-3 text-sm font-medium text-[#374151]">{v.para}</p>
                <Link href={registro(v.id)} className={`${BTN_VERDE} mt-6 w-full`}>Começar 14 dias grátis</Link>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-[#6B7280]">Pagamento por Pix ou cartão, pelo Asaas. Os termos estão em <Link href="/termos" className="underline">Termos de uso</Link>.</p>
        </div>
      </section>

      {/* 7. PDV: NÃO FISCAL x FISCAL */}
      <section id="pdv" className="bg-white">
        <div className="mx-auto max-w-5xl px-5 py-16 sm:py-24">
          <div className="text-center">
            <Titulo>PDV: entenda a diferença.</Titulo>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border-2 border-[#E5E7EB] p-7">
              <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">INTRO e PRO</p>
              <h3 className="mt-2 text-2xl font-black text-[#111827]">PDV não fiscal</h3>
              <p className="mt-3 text-[#374151]">Serve para o seu controle: vende, baixa o estoque, controla o caixa e o fiado. Não emite cupom nem nota fiscal e não faz escrituração contábil.</p>
            </div>
            <div className="rounded-2xl border-2 border-[#111827] bg-[#111827] p-7 text-white">
              <p className="text-xs font-bold uppercase tracking-wider text-[#34D399]">PREMIUM</p>
              <h3 className="mt-2 text-2xl font-black">PDV fiscal</h3>
              <p className="mt-3 text-gray-200">Emite o cupom fiscal (NFC-e) na hora da venda, direto do PDV. Precisa de certificado digital A1 e do CSC da NFC-e. A emissão está em validação com clientes reais.</p>
            </div>
          </div>
          <AvisoPdv className="mt-8" />
        </div>
      </section>

      {/* 8. PARA QUEM É */}
      <section id="para-quem" className="bg-[#F0FDF4]">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <Titulo>Feito para MEI e Simples Nacional.</Titulo>
            <p className="mt-4 text-lg text-[#374151]">
              O SyncroMoney atende empresas do Simples Nacional e MEI. Se a sua empresa é de outro regime (Lucro Presumido ou Lucro Real), o sistema não é indicado para emitir notas fiscais.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { i: Wrench, t: 'Instalador e eletricista' },
              { i: HardHat, t: 'Prestador de serviço: gesso, pintura, serralheria, ar-condicionado' },
              { i: Store, t: 'Lojista e comércio pequeno' },
              { i: Briefcase, t: 'Engenheiro, arquiteto e pequena construtora' },
            ].map(({ i: Icon, t }) => (
              <div key={t} className="rounded-2xl border border-[#BBF7D0] bg-white p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#059669]"><Icon className="h-5 w-5" /></span>
                <p className="mt-3 font-bold text-[#111827]">{t}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-[#6B7280]">O SyncroMoney não substitui o seu contador.</p>
        </div>
      </section>

      {/* 9. FAQ */}
      <section id="duvidas" className="bg-white">
        <div className="mx-auto max-w-3xl px-5 py-16 sm:py-24">
          <Titulo className="text-center">Perguntas frequentes</Titulo>
          <div className="mt-10 divide-y divide-[#E5E7EB] rounded-2xl border border-[#E5E7EB]">
            {FAQ.map((f) => (
              <details key={f.p} className="group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-[#111827]">
                  {f.p}
                  <span className="text-xl text-[#059669] transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-[#374151]">{f.r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 10. CHAMADA FINAL */}
      <section className="bg-[#059669]">
        <div className="mx-auto max-w-4xl px-5 py-16 text-center sm:py-20">
          <h2 className="text-3xl font-black leading-tight text-white sm:text-5xl">Comece hoje. Em 14 dias você vê a diferença.</h2>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {VERSOES_LANDING.map((v) => (
              <Link key={v.id} href={registro(v.id)} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-base font-bold text-[#047857] transition-colors hover:bg-[#ECFDF5]">
                Quero o {v.nome} <ArrowRight className="h-4 w-4" />
              </Link>
            ))}
          </div>
          <a href={waLink('Olá! Tenho uma dúvida sobre o SyncroMoney.')} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white underline">
            <MessageCircle className="h-4 w-4" /> Tirar dúvida no WhatsApp
          </a>
        </div>
      </section>
    </>
  )
}
