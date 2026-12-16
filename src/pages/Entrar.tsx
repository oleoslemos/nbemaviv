import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

const campo = 'w-full rounded border border-slate-300 bg-white px-3 py-2 outline-none focus:border-teal-600'

export default function Entrar() {
  const { session, entrar } = useAuth()
  const [identificador, setIdentificador] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  if (session) return <Navigate to="/painel" replace />

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    setEnviando(true)
    const mensagem = await entrar(identificador, senha)
    if (mensagem) setErro(mensagem)
    setEnviando(false)
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-5 p-6">
      <div>
        <h1 className="text-2xl font-semibold text-teal-800">Bem Aviv</h1>
        <p className="text-sm text-slate-600">Acesso restrito. Os cadastros são feitos pelo administrador.</p>
      </div>

      <form onSubmit={enviar} className="flex flex-col gap-3">
        <input
          className={campo}
          placeholder="E-mail ou usuário"
          value={identificador}
          onChange={(e) => setIdentificador(e.target.value)}
          required
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="username"
        />
        <input
          className={campo}
          type="password"
          placeholder="Senha"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          required
          autoComplete="current-password"
        />

        {erro && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>}

        <button
          type="submit"
          disabled={enviando}
          className="rounded bg-teal-700 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {enviando ? 'Aguarde…' : 'Entrar'}
        </button>
      </form>
    </main>
  )
}
