import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { mascararWhatsapp, somenteDigitos } from '@/lib/formatos'
import type { DadosUsuario } from '@/lib/usuarios'
import { ROTULO_PAPEL, type Papel } from '@/types'

const PAPEIS = Object.keys(ROTULO_PAPEL) as Papel[]
const campo = 'w-full rounded border border-slate-300 bg-white px-3 py-2 outline-none focus:border-teal-600'

type Props = {
  inicial: DadosUsuario
  rotuloBotao: string
  rotuloEnviando: string
  /** Quando o administrador edita a si mesmo, o papel não pode mudar. */
  papelTravado?: boolean
  /** Devolve a mensagem de erro, ou null se deu certo. */
  onEnviar: (dados: DadosUsuario) => Promise<string | null>
}

export default function FormularioUsuario({ inicial, rotuloBotao, rotuloEnviando, papelTravado, onEnviar }: Props) {
  const [nome, setNome] = useState(inicial.nome)
  const [usuario, setUsuario] = useState(inicial.usuario)
  const [email, setEmail] = useState(inicial.email)
  const [whatsapp, setWhatsapp] = useState(inicial.whatsapp)
  const [papel, setPapel] = useState<Papel>(inicial.papel)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  function aoDigitarWhatsapp(novo: string) {
    setWhatsapp((anterior) => {
      const formatado = mascararWhatsapp(novo)
      // Apagou só um separador "(", ")", espaço ou "-": remove também o último dígito.
      if (novo.length < anterior.length && formatado === anterior) {
        return mascararWhatsapp(somenteDigitos(novo).slice(0, -1))
      }
      return formatado
    })
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    if (somenteDigitos(whatsapp).length < 10) {
      setErro('Informe o WhatsApp completo, com DDD.')
      return
    }
    setEnviando(true)
    const mensagem = await onEnviar({ nome, usuario, email, whatsapp, papel })
    if (mensagem) setErro(mensagem)
    setEnviando(false)
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-3">
      <input
        className={campo}
        placeholder="NOME COMPLETO"
        value={nome}
        onChange={(e) => setNome(e.target.value.toLocaleUpperCase('pt-BR'))}
        required
        minLength={2}
        maxLength={80}
        autoComplete="off"
      />
      <input
        className={campo}
        placeholder="nome de usuário (ex.: maria.silva)"
        value={usuario}
        onChange={(e) => setUsuario(e.target.value.toLowerCase().replace(/\s/g, ''))}
        required
        minLength={3}
        maxLength={30}
        pattern="[a-z0-9._\-]{3,30}"
        title="Letras minúsculas, números, ponto, hífen ou sublinhado (3 a 30 caracteres)"
        autoCapitalize="none"
        autoComplete="off"
      />
      <input
        className={campo}
        type="tel"
        inputMode="numeric"
        placeholder="WhatsApp: (48) 9 9999-9999"
        value={whatsapp}
        onChange={(e) => aoDigitarWhatsapp(e.target.value)}
        required
        maxLength={16}
        autoComplete="off"
      />
      <input
        className={campo}
        type="email"
        placeholder="e-mail"
        value={email}
        onChange={(e) => setEmail(e.target.value.toLowerCase().trim())}
        required
        autoCapitalize="none"
        autoComplete="off"
      />
      <label className="flex items-center gap-2 text-sm">
        Papel
        <select
          value={papel}
          disabled={papelTravado}
          onChange={(e) => setPapel(e.target.value as Papel)}
          className="rounded border border-slate-300 bg-white px-2 py-1 disabled:opacity-60"
        >
          {PAPEIS.map((p) => (
            <option key={p} value={p}>
              {ROTULO_PAPEL[p]}
            </option>
          ))}
        </select>
        {papelTravado && <span className="text-xs text-slate-500">Você não pode alterar o próprio papel.</span>}
      </label>

      {erro && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>}

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={enviando}
          className="rounded bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {enviando ? rotuloEnviando : rotuloBotao}
        </button>
        <Link to="/usuarios" className="text-sm text-slate-600 underline">
          Cancelar
        </Link>
      </div>
    </form>
  )
}
