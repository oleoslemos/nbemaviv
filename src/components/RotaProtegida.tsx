import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import type { Papel } from '@/types'
import Carregando from '@/components/Carregando'
import AguardandoLiberacao from '@/pages/AguardandoLiberacao'

type Props = {
  /** Se informado, só esses papéis acessam; os demais voltam ao painel. */
  papeis?: Papel[]
  children: ReactNode
}

export default function RotaProtegida({ papeis, children }: Props) {
  const { session, perfil, carregando } = useAuth()

  if (carregando) return <Carregando />
  if (!session) return <Navigate to="/entrar" replace />
  if (!perfil || !perfil.ativo) return <AguardandoLiberacao />
  if (papeis && !papeis.includes(perfil.papel)) return <Navigate to="/painel" replace />

  return <>{children}</>
}
