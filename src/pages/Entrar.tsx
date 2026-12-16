import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

type Aba = 'entrar' | 'cadastrar'

export default function Entrar() {
  const { session, entrar, cadastrar } = useAuth()
  const [aba, setAba] = useState<Aba>('entrar')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  if (session) return <Navigate to="/painel" replace />

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    setAviso(null)
    setEnviando(true)
    if (aba === 'entrar') {
      const mensagem = await entrar(email, senha)
      if (mensagem) setErro(mensagem)
    } else {
      const resultado = await cadastrar(nome, email, senha)
      if (resultado.erro) {
        setErro(resultado.erro)
      } else {
        setAviso(
          resultado.precisaConfirmar
            ? 'Conta criada! Confirme seu e-mail pelo link que enviamos e depois aguarde a liberação de um administrador.'
            : 'Conta criada! Aguarde a liberação de um administrador.',
        )
      }
    }
    setEnviando(false)
  }

  const campo = 'w-full rounded border border-slate-300 bg-white px-3 py-2 outline-none focus:border-teal-600'

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-5 p-6">
      <h1 className="text-2xl font-semibold text-teal-800">Bem Aviv</h1>

      <div className="grid grid-cols-2 rounded bg-slate-200 p-1 text-sm">
        {(['entrar', 'cadastrar'] as Aba[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setAba(item)
              setErro(null)
              setAviso(null)
            }}
            className={`rounded py-2 ${aba === item ? 'bg-white font-medium shadow-sm' : 'text-slate-600'}`}
          >
            {item === 'entrar' ? 'Entrar' : 'Criar conta'}
          </button>
        ))}
      </div>

      <form onSubmit={enviar} className="flex flex-col gap-3">
        {aba === 'cadastrar' && (
          <input
            className={campo}
            placeholder="Seu nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
            minLength={2}
            autoComplete="name"
          />
        )}
        <input
          className={campo}
          type="email"
          placeholder="E-mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
        <input
          className={campo}
          type="password"
          placeholder="Senha (mín. 6 caracteres)"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          required
          minLength={6}
          autoComplete={aba === 'entrar' ? 'current-password' : 'new-password'}
        />

        {erro && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>}
        {aviso && <p className="rounded bg-emerald-50 p-2 text-sm text-emerald-800">{aviso}</p>}

        <button
          type="submit"
          disabled={enviando}
          className="rounded bg-teal-700 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {enviando ? 'Aguarde…' : aba === 'entrar' ? 'Entrar' : 'Criar conta'}
        </button>
      </form>
    </main>
  )
}
