import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import type { Perfil } from '@/types'
import { AuthContext, type AuthContextValue } from './AuthContext'

function traduzirErro(mensagem: string): string {
  const m = mensagem.toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (m.includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar (veja sua caixa de entrada).'
  if (m.includes('user already registered')) return 'Este e-mail já está cadastrado. Use a aba "Entrar".'
  if (m.includes('password should be at least')) return 'A senha precisa ter pelo menos 6 caracteres.'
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
      .select('id, nome, email, papel, ativo, criado_em')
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

  const entrar = useCallback(async (email: string, senha: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha })
    return error ? traduzirErro(error.message) : null
  }, [])

  const cadastrar = useCallback(async (nome: string, email: string, senha: string) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: senha,
      options: { data: { nome: nome.trim() } },
    })
    if (error) return { erro: traduzirErro(error.message), precisaConfirmar: false }
    return { erro: null, precisaConfirmar: !data.session }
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
      cadastrar,
      sair,
      recarregarPerfil,
    }),
    [session, perfil, inicializando, entrar, cadastrar, sair, recarregarPerfil],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}
