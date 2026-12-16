import { createContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Perfil } from '@/types'

export type AuthContextValue = {
  session: Session | null
  /** undefined = ainda carregando; null = usuário sem perfil */
  perfil: Perfil | null | undefined
  carregando: boolean
  /** Aceita e-mail ou nome de usuário. Devolve a mensagem de erro, ou null se entrou. */
  entrar: (identificador: string, senha: string) => Promise<string | null>
  sair: () => Promise<void>
  recarregarPerfil: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
