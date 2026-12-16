import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '@/lib/supabase'

type Etapa = 'verificando' | 'pronto' | 'invalido'

const campo = 'w-full rounded border border-slate-300 bg-white px-3 py-2 outline-none focus:border-teal-600'

// Abre o link que o administrador enviou pelo WhatsApp e deixa a pessoa criar a própria senha.
export default function DefinirSenha() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [etapa, setEtapa] = useState<Etapa>('verificando')
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  // O link vale uma vez só: garante que a verificação roda uma única vez.
  const iniciou = useRef(false)

  useEffect(() => {
    if (iniciou.current) return
    iniciou.current = true

    const tokenHash = params.get('token_hash')
    if (!tokenHash) {
      setEtapa('invalido')
      return
    }
    // Tira o código da barra de endereço.
    window.history.replaceState(null, '', '/definir-senha')
    supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' }).then(({ error }) => {
      setEtapa(error ? 'invalido' : 'pronto')
    })
  }, [params])

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    if (senha !== confirmacao) {
      setErro('As senhas não são iguais.')
      return
    }
    setSalvando(true)
    const { error } = await supabase.auth.updateUser({ password: senha })
    setSalvando(false)
    if (error) {
      setErro('Não foi possível salvar a senha. Tente uma senha mais forte ou peça um novo link.')
      return
    }
    navigate('/painel', { replace: true })
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-5 p-6">
      <h1 className="text-2xl font-semibold text-teal-800">Bem Aviv</h1>

      {etapa === 'verificando' && <p className="text-slate-600">Verificando seu link…</p>}

      {etapa === 'invalido' && (
        <div className="flex flex-col gap-3">
          <p className="rounded bg-red-50 p-3 text-sm text-red-700">
            Este link não é mais válido: ele já foi usado ou venceu. Peça um novo link ao administrador.
          </p>
          <Link to="/entrar" className="text-sm text-teal-800 underline">
            Ir para o login
          </Link>
        </div>
      )}

      {etapa === 'pronto' && (
        <form onSubmit={salvar} className="flex flex-col gap-3">
          <p className="text-slate-700">Crie a sua senha de acesso.</p>
          <input
            className={campo}
            type="password"
            placeholder="Nova senha (mín. 8 caracteres)"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
          />
          <input
            className={campo}
            type="password"
            placeholder="Repita a senha"
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
          />
          {erro && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>}
          <button
            type="submit"
            disabled={salvando}
            className="rounded bg-teal-700 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {salvando ? 'Salvando…' : 'Salvar senha e entrar'}
          </button>
        </form>
      )}
    </main>
  )
}
