import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { entrarComUsuario } from '@/lib/usuarios'
import { COLUNAS_PERFIL, type Perfil } from '@/types'
import { AuthContext, type AuthContextValue } from './AuthContext'

function traduzirErro(mensagem: string): string {
  const m = mensagem.toLowerCase()
  if (m.includes('invalid login credentials')) return 'Usuário ou senha incorretos.'
  if (m.includes('banned')) return 'Acesso desativado. Fale com o administrador.'
  if (m.includes('rate limit')) return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.'
  return 'Não foi possível concluir. Tente novamente.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [perfil, setPerfil] = useState<Perfil | null | undefined>(undefined)
  const [inicializando, setInicializando] = useState(true)

  const carregarPerfil = useCallback(async (userId: string) => {
    const { data } = await supabase
      .from('bemaviv_perfis')
      .select(COLUNAS_PERFIL)
      .eq('id', userId)
      .maybeSingle()
    setPerfil((data as Perfil | null) ?? null)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (data.session) void carregarPerfil(data.session.user.id)
      setInicializando(false)
    })

    const { data: assinatura } = supabase.auth.onAuthStateChange((_evento, novaSessao) => {
      setSession(novaSessao)
      if (!novaSessao) {
        setPerfil(undefined)
        return
      }
      // Não chamar o Supabase direto dentro deste callback (pode travar); adia um ciclo.
      setTimeout(() => void carregarPerfil(novaSessao.user.id), 0)
    })

    return () => assinatura.subscription.unsubscribe()
  }, [carregarPerfil])

  const entrar = useCallback(async (identificador: string, senha: string) => {
    const texto = identificador.trim()
    if (texto.includes('@')) {
      const { error } = await supabase.auth.signInWithPassword({ email: texto, password: senha })
      return error ? traduzirErro(error.message) : null
    }
    // Nome de usuário: a busca do e-mail é feita no servidor, para não expor e-mails de ninguém.
    const resposta = await entrarComUsuario(texto.toLowerCase(), senha)
    if (resposta.dados === null) return resposta.erro
    const { error } = await supabase.auth.setSession(resposta.dados)
    return error ? traduzirErro(error.message) : null
  }, [])

  const sair = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  const recarregarPerfil = useCallback(async () => {
    if (session) await carregarPerfil(session.user.id)
  }, [session, carregarPerfil])

  const valor = useMemo<AuthContextValue>(
    () => ({
      session,
      perfil,
      carregando: inicializando || (session !== null && perfil === undefined),
      entrar,
      sair,
      recarregarPerfil,
    }),
    [session, perfil, inicializando, entrar, sair, recarregarPerfil],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}
