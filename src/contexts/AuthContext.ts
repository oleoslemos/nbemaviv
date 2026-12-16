import { createContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Perfil } from '@/types'

export type AuthContextValue = {
  session: Session | null
  /** undefined = ainda carregando; null = usuário sem perfil */
  perfil: Perfil | null | undefined
  carregando: boolean
  entrar: (email: string, senha: string) => Promise<string | null>
  cadastrar: (nome: string, email: string, senha: string) => Promise<{ erro: string | null; precisaConfirmar: boolean }>
  sair: () => Promise<void>
  recarregarPerfil: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
