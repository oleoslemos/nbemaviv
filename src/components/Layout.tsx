import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { ROTULO_PAPEL } from '@/types'

export default function Layout() {
  const { perfil, sair } = useAuth()

  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded px-3 py-1.5 text-sm ${isActive ? 'bg-teal-700 text-white' : 'text-slate-700 hover:bg-slate-200'}`

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-3 px-4 py-3">
          <span className="font-semibold text-teal-800">Bem Aviv</span>
          <nav className="flex flex-1 gap-1">
            <NavLink to="/painel" className={link}>
              Início
            </NavLink>
            <NavLink to="/eventos" className={link}>
              Eventos
            </NavLink>
            {perfil?.papel === 'administrador' && (
              <NavLink to="/usuarios" className={link}>
                Usuários
              </NavLink>
            )}
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-600">
              {perfil?.nome} · {perfil && ROTULO_PAPEL[perfil.papel]}
            </span>
            <button onClick={() => void sair()} className="text-teal-800 underline">
              Sair
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-4xl p-4">
        <Outlet />
      </div>
    </div>
  )
}
