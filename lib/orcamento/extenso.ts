// Valor em reais por extenso (até 999.999.999,99), para recibos.
const UN = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove']
const DEZ = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa']
const CEN = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos']

function ate999(n: number): string {
  if (n === 0) return ''
  if (n === 100) return 'cem'
  const c = Math.floor(n / 100)
  const r = n % 100
  const partes: string[] = []
  if (c) partes.push(CEN[c])
  if (r) partes.push(r < 20 ? UN[r] : DEZ[Math.floor(r / 10)] + (r % 10 ? ' e ' + UN[r % 10] : ''))
  return partes.join(' e ')
}

function inteiro(n: number): string {
  if (n === 0) return 'zero'
  const mi = Math.floor(n / 1_000_000)
  const mil = Math.floor((n % 1_000_000) / 1000)
  const resto = n % 1000
  const partes: string[] = []
  if (mi) partes.push(ate999(mi) + (mi === 1 ? ' milhão' : ' milhões'))
  if (mil) partes.push(mil === 1 ? 'mil' : ate999(mil) + ' mil')
  if (resto) partes.push(ate999(resto))
  if (partes.length <= 1) return partes[0]
  const ultimo = partes[partes.length - 1]
  // "e" antes do último bloco quando ele é < 100 ou centena exata
  const liga = resto && (resto < 100 || resto % 100 === 0) ? ' e ' : ', '
  return partes.slice(0, -1).join(', ') + liga + ultimo
}

export function valorPorExtenso(valor: number): string {
  const cent = Math.round(Math.max(0, valor) * 100)
  const reais = Math.floor(cent / 100)
  const cts = cent % 100
  const r = reais ? `${inteiro(reais)} ${reais === 1 ? 'real' : reais % 1_000_000 === 0 ? 'de reais' : 'reais'}` : ''
  const c = cts ? `${inteiro(cts)} ${cts === 1 ? 'centavo' : 'centavos'}` : ''
  if (r && c) return `${r} e ${c}`
  return r || c || 'zero real'
}
