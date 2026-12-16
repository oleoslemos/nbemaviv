import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import ConviteWhatsApp from '@/components/ConviteWhatsApp'
import { criarUsuario, type Convite } from '@/lib/usuarios'
import { ROTULO_PAPEL, type Papel } from '@/types'

const PAPEIS = Object.keys(ROTULO_PAPEL) as Papel[]
const campo = 'w-full rounded border border-slate-300 bg-white px-3 py-2 outline-none focus:border-teal-600'

export default function NovoUsuario() {
  const [nome, setNome] = useState('')
  const [usuario, setUsuario] = useState('')
  const [email, setEmail] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [papel, setPapel] = useState<Papel>('representante')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [convite, setConvite] = useState<Convite | null>(null)

  function limpar() {
    setNome('')
    setUsuario('')
    setEmail('')
    setWhatsapp('')
    setPapel('representante')
    setConvite(null)
    setErro(null)
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    setEnviando(true)
    const resposta = await criarUsuario({ nome, usuario, email, whatsapp, papel })
    if (resposta.erro) setErro(resposta.erro)
    else setConvite(resposta.dados)
    setEnviando(false)
  }

  if (convite) {
    return (
      <section className="flex max-w-lg flex-col gap-4">
        <h1 className="text-xl font-semibold">Usuário criado</h1>
        <ConviteWhatsApp convite={convite} />
        <div className="flex gap-4 text-sm">
          <button type="button" onClick={limpar} className="text-teal-800 underline">
            Cadastrar outro
          </button>
          <Link to="/usuarios" className="text-teal-800 underline">
            Voltar para a lista
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="flex max-w-lg flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold">Novo usuário</h1>
        <p className="text-sm text-slate-600">
          A pessoa já entra liberada. Depois de salvar, você envia o link para ela criar a própria senha pelo
          WhatsApp.
        </p>
      </div>

      <form onSubmit={enviar} className="flex flex-col gap-3">
        <input
          className={campo}
          placeholder="Nome completo"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          required
          minLength={2}
          maxLength={80}
          autoComplete="off"
        />
        <input
          className={campo}
          placeholder="Nome de usuário (ex.: maria.silva)"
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
          placeholder="WhatsApp com DDD, ex.: (48) 99999-0000"
          value={whatsapp}
          onChange={(e) => setWhatsapp(e.target.value)}
          required
          autoComplete="off"
        />
        <input
          className={campo}
          type="email"
          placeholder="E-mail (opcional)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="off"
        />
        <label className="flex items-center gap-2 text-sm">
          Papel
          <select
            value={papel}
            onChange={(e) => setPapel(e.target.value as Papel)}
            className="rounded border border-slate-300 bg-white px-2 py-1"
          >
            {PAPEIS.map((p) => (
              <option key={p} value={p}>
                {ROTULO_PAPEL[p]}
              </option>
            ))}
          </select>
        </label>

        {erro && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>}

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={enviando}
            className="rounded bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {enviando ? 'Criando…' : 'Criar e gerar link'}
          </button>
          <Link to="/usuarios" className="text-sm text-slate-600 underline">
            Cancelar
          </Link>
        </div>
      </form>
    </section>
  )
}
