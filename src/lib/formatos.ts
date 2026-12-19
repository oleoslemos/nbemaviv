export const somenteDigitos = (valor: string): string => valor.replace(/\D/g, '')

/**
 * Máscara de WhatsApp enquanto a pessoa digita.
 * Celular: (48) 9 9153-1493 · Fixo: (48) 3333-4444. Aceita número guardado com DDI 55.
 */
export function mascararWhatsapp(valor: string): string {
  let d = somenteDigitos(valor)
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2)
  d = d.slice(0, 11)
  if (d.length === 0) return ''

  const ddd = d.slice(0, 2)
  if (d.length <= 2) return `(${ddd}`

  const resto = d.slice(2)
  if (resto[0] === '9') {
    const meio = resto.slice(1, 5)
    const fim = resto.slice(5)
    return `(${ddd}) 9${meio ? ` ${meio}` : ''}${fim ? `-${fim}` : ''}`
  }
  const meio = resto.slice(0, 4)
  const fim = resto.slice(4)
  return `(${ddd}) ${meio}${fim ? `-${fim}` : ''}`
}

const dois = (n: number) => String(n).padStart(2, '0')

/** Converte uma data (ISO ou Date) para o formato do campo datetime-local, no horário do navegador. */
export function paraInputLocal(data: string | Date): string {
  const d = new Date(data)
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}T${dois(d.getHours())}:${dois(d.getMinutes())}`
}

/** Valor do campo datetime-local (horário do navegador) para ISO, que é o que vai ao banco. */
export const deInputLocal = (valor: string): string => new Date(valor).toISOString()

export const formatarDataHora = (iso: string): string =>
  new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

/** "LEONARDO SILVA LEMOS" -> "Leonardo" */
export function primeiroNome(nome: string): string {
  const primeiro = nome.trim().split(/\s+/)[0] ?? ''
  return primeiro.charAt(0).toLocaleUpperCase('pt-BR') + primeiro.slice(1).toLocaleLowerCase('pt-BR')
}

/** "LEONARDO SILVA LEMOS" -> "LL" */
export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  const primeira = partes[0].charAt(0)
  const ultima = partes.length > 1 ? partes[partes.length - 1].charAt(0) : ''
  return (primeira + ultima).toLocaleUpperCase('pt-BR')
}

export function saudacao(agora: Date = new Date()): string {
  const h = agora.getHours()
  if (h < 12) return 'Bom dia'
  if (h < 18) return 'Boa tarde'
  return 'Boa noite'
}

/** Remove acentos e põe em minúsculas, para busca. */
export const semAcento = (texto: string): string =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** "16/12 · 14:00 às 18:00" no mesmo dia; "16/12 14:00 → 20/12 18:00" em dias diferentes. */
export function formatarPeriodo(deIso: string, ateIso: string): string {
  const de = new Date(deIso)
  const ate = new Date(ateIso)
  const dia = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  const hora = (d: Date) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  if (de.toDateString() === ate.toDateString()) return `${dia(de)} · ${hora(de)} às ${hora(ate)}`
  return `${dia(de)} ${hora(de)} → ${dia(ate)} ${hora(ate)}`
}

/** 88010400 vira 88010-400. */
export function mascararCep(valor: string): string {
  const d = somenteDigitos(valor).slice(0, 8)
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d
}

/** Idade em anos completos a partir de "AAAA-MM-DD"; null se a data não existir. */
export function calcularIdade(nascimento: string, hoje: Date = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(nascimento)
  if (!m) return null
  const ano = Number(m[1])
  const mes = Number(m[2])
  const dia = Number(m[3])
  const data = new Date(ano, mes - 1, dia)
  if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) return null
  let idade = hoje.getFullYear() - ano
  if (hoje.getMonth() < mes - 1 || (hoje.getMonth() === mes - 1 && hoje.getDate() < dia)) idade -= 1
  return idade
}

const PARTICULAS = new Set(['da', 'de', 'do', 'das', 'dos', 'e'])

/** "MARIA DA SILVA" ou "maria da silva" vira "Maria da Silva". */
export function nomeProprio(nome: string): string {
  return nome
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('pt-BR')
    .split(' ')
    .map((p, i) => (i > 0 && PARTICULAS.has(p) ? p : p.charAt(0).toLocaleUpperCase('pt-BR') + p.slice(1)))
    .join(' ')
}

/** "12345678901" vira "123.456.789-01" (aceita digitação parcial). */
export function mascararCpf(valor: string): string {
  const d = somenteDigitos(valor).slice(0, 11)
  if (d.length > 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`
  if (d.length > 6) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`
  if (d.length > 3) return `${d.slice(0, 3)}.${d.slice(3)}`
  return d
}

/** Confere os dois dígitos verificadores do CPF. */
export function cpfValido(valor: string): boolean {
  const d = somenteDigitos(valor)
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false
  const digito = (tam: number): number => {
    let soma = 0
    for (let i = 0; i < tam; i++) soma += Number(d[i]) * (tam + 1 - i)
    const resto = (soma * 10) % 11
    return resto === 10 ? 0 : resto
  }
  return digito(9) === Number(d[9]) && digito(10) === Number(d[10])
}
