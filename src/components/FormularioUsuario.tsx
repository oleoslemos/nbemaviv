import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Check, Loader2, Save } from 'lucide-react'
import { Aviso, Campo, Secao } from '@/components/ui'
import { mascararWhatsapp, somenteDigitos } from '@/lib/formatos'
import type { DadosUsuario } from '@/lib/usuarios'
import { DESCRICAO_PAPEL, ROTULO_PAPEL, type Papel } from '@/types'

const PAPEIS = Object.keys(ROTULO_PAPEL) as Papel[]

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
    <form onSubmit={enviar} className="flex max-w-2xl flex-col gap-5">
      <Secao titulo="Dados da pessoa">
        <Campo rotulo="Nome completo">
          <input
            className="campo uppercase"
            value={nome}
            onChange={(e) => setNome(e.target.value.toLocaleUpperCase('pt-BR'))}
            required
            minLength={2}
            maxLength={80}
            autoComplete="off"
          />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Usuário" dica="Letras minúsculas, números, ponto ou hífen.">
            <input
              className="campo"
              placeholder="maria.silva"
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
          </Campo>
          <Campo rotulo="WhatsApp">
            <input
              className="campo"
              type="tel"
              inputMode="numeric"
              placeholder="(48) 9 9999-9999"
              value={whatsapp}
              onChange={(e) => aoDigitarWhatsapp(e.target.value)}
              required
              maxLength={16}
              autoComplete="off"
            />
          </Campo>
        </div>
        <Campo rotulo="E-mail">
          <input
            className="campo"
            type="email"
            placeholder="maria@exemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value.toLowerCase().trim())}
            required
            autoCapitalize="none"
            autoComplete="off"
          />
        </Campo>
      </Secao>

      <Secao titulo="Papel" descricao="Define o que a pessoa pode fazer no sistema.">
        <div role="radiogroup" aria-label="Papel" className="grid gap-3 sm:grid-cols-3">
          {PAPEIS.map((p) => {
            const selecionado = papel === p
            return (
              <label
                key={p}
                className={`flex flex-col gap-1 rounded-xl p-3.5 transition focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-marca-500 ${
                  selecionado ? 'bg-marca-50 ring-2 ring-marca-500' : 'bg-white ring-1 ring-tinta-200 hover:ring-marca-300'
                } ${papelTravado ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
              >
                <input
                  type="radio"
                  name="papel"
                  className="sr-only"
                  checked={selecionado}
                  disabled={papelTravado}
                  onChange={() => setPapel(p)}
                />
                <span className="flex items-center justify-between gap-2 font-semibold text-tinta">
                  {ROTULO_PAPEL[p]}
                  {selecionado && <Check className="size-4 text-marca-600" strokeWidth={3} aria-hidden />}
                </span>
                <span className="text-sm text-tinta-600">{DESCRICAO_PAPEL[p]}</span>
              </label>
            )
          })}
        </div>
        {papelTravado && <p className="text-sm text-tinta-600">Você não pode alterar o próprio papel.</p>}
      </Secao>

      {erro && <Aviso tom="erro">{erro}</Aviso>}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
        <Link to="/usuarios" className="btn-fantasma">
          Cancelar
        </Link>
        <button type="submit" disabled={enviando} className="btn-primario min-h-12 flex-1 text-base sm:flex-none sm:px-8">
          {enviando ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Save className="size-5" aria-hidden />}
          {enviando ? rotuloEnviando : rotuloBotao}
        </button>
      </div>
    </form>
  )
}
