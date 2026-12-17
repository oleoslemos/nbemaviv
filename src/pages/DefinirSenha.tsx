import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2, ShieldCheck } from 'lucide-react'
import TelaAcesso from '@/components/TelaAcesso'
import { Aviso } from '@/components/ui'
import { supabase } from '@/lib/supabase'

type Etapa = 'verificando' | 'pronto' | 'invalido'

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
    <TelaAcesso
      titulo={etapa === 'invalido' ? 'Link expirado' : 'Crie sua senha'}
      descricao={etapa === 'pronto' ? 'Use pelo menos 8 caracteres. Você vai usá-la para entrar no sistema.' : undefined}
    >
      {etapa === 'verificando' && (
        <p className="flex items-center gap-2 text-tinta-600">
          <Loader2 className="size-5 animate-spin" aria-hidden /> Verificando seu link…
        </p>
      )}

      {etapa === 'invalido' && (
        <div className="flex flex-col gap-4">
          <Aviso tom="erro">
            Este link não é mais válido: ele já foi usado ou venceu. Peça um novo link ao administrador.
          </Aviso>
          <Link to="/entrar" className="btn-secundario">
            Ir para o login
          </Link>
        </div>
      )}

      {etapa === 'pronto' && (
        <form onSubmit={salvar} className="flex flex-col gap-4">
          <label className="block">
            <span className="rotulo">Nova senha</span>
            <input
              className="campo"
              type="password"
              placeholder="Mínimo de 8 caracteres"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
          </label>
          <label className="block">
            <span className="rotulo">Repita a senha</span>
            <input
              className="campo"
              type="password"
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
          </label>
          {erro && <Aviso tom="erro">{erro}</Aviso>}
          <button type="submit" disabled={salvando} className="btn-primario min-h-12 text-base">
            {salvando ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <ShieldCheck className="size-5" aria-hidden />}
            {salvando ? 'Salvando…' : 'Salvar senha e entrar'}
          </button>
        </form>
      )}
    </TelaAcesso>
  )
}
