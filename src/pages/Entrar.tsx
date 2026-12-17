import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, Lock, LogIn, User } from 'lucide-react'
import TelaAcesso from '@/components/TelaAcesso'
import { Aviso } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'

export default function Entrar() {
  const { session, entrar } = useAuth()
  const [identificador, setIdentificador] = useState('')
  const [senha, setSenha] = useState('')
  const [verSenha, setVerSenha] = useState(false)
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
    <TelaAcesso titulo="Bem-vindo de volta" descricao="Entre com seu e-mail ou usuário.">
      <form onSubmit={enviar} className="flex flex-col gap-4">
        <label className="block">
          <span className="rotulo">E-mail ou usuário</span>
          <span className="relative block">
            <User className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-tinta-500" aria-hidden />
            <input
              className="campo pl-11"
              value={identificador}
              onChange={(e) => setIdentificador(e.target.value)}
              required
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="username"
              enterKeyHint="next"
            />
          </span>
        </label>

        <label className="block">
          <span className="rotulo">Senha</span>
          <span className="relative block">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-tinta-500" aria-hidden />
            <input
              className="campo px-11"
              type={verSenha ? 'text' : 'password'}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
              autoComplete="current-password"
              enterKeyHint="go"
            />
            <button
              type="button"
              onClick={() => setVerSenha((v) => !v)}
              aria-label={verSenha ? 'Ocultar senha' : 'Mostrar senha'}
              className="absolute right-1.5 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-tinta-500 hover:bg-tinta-100 hover:text-tinta"
            >
              {verSenha ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
            </button>
          </span>
        </label>

        {erro && <Aviso tom="erro">{erro}</Aviso>}

        <button type="submit" disabled={enviando} className="btn-primario mt-1 min-h-12 text-base">
          {enviando ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <LogIn className="size-5" aria-hidden />}
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>

        <p className="text-center text-sm text-tinta-600">
          Acesso restrito. Os cadastros são feitos pelo administrador.
        </p>
      </form>
    </TelaAcesso>
  )
}
