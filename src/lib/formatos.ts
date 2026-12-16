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
