import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { CalendarDays, House, LogOut, Users, type LucideIcon } from 'lucide-react'
import Marca from '@/components/Marca'
import { Avatar } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { ehAdmin, ROTULO_PAPEL } from '@/types'

type Item = { para: string; rotulo: string; icone: LucideIcon }

/** Menu da conta no topo (celular): nome, papel e "Sair". */
function MenuConta() {
  const { perfil, sair } = useAuth()
  const [aberto, setAberto] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!aberto) return
    const fora = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAberto(false)
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(false)
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', esc)
    }
  }, [aberto])

  if (!perfil) return null

  return (
    <div ref={raiz} className="relative">
      <button
        type="button"
        aria-label="Minha conta"
        aria-expanded={aberto}
        onClick={() => setAberto((v) => !v)}
        className="rounded-full ring-2 ring-transparent transition hover:ring-marca-200"
      >
        <Avatar nome={perfil.nome} papel={perfil.papel} className="size-10" />
      </button>
      {aberto && (
        <div className="absolute right-0 top-12 z-50 w-64 animate-surgir rounded-2xl bg-white p-2 shadow-elevado ring-1 ring-tinta-200">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-bold text-tinta">{perfil.nome}</p>
            <p className="text-xs text-tinta-600">{ROTULO_PAPEL[perfil.papel]}</p>
          </div>
          <button
            type="button"
            onClick={() => void sair()}
            className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm font-semibold text-red-700 hover:bg-red-50"
          >
            <LogOut className="size-4" aria-hidden /> Sair
          </button>
        </div>
      )}
    </div>
  )
}

export default function Layout() {
  const { perfil, sair } = useAuth()
  const { pathname } = useLocation()

  const itens: Item[] = [
    { para: '/painel', rotulo: 'Início', icone: House },
    { para: '/eventos', rotulo: 'Eventos', icone: CalendarDays },
    ...(ehAdmin(perfil) ? [{ para: '/usuarios', rotulo: 'Usuários', icone: Users }] : []),
  ]

  return (
    <div className="min-h-dvh lg:pl-72 print:pl-0">
      {/* Barra lateral (computador e tablet na horizontal) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col justify-between bg-gradient-to-b from-marca-800 to-marca-950 p-5 text-white lg:flex print:hidden">
        <div className="flex flex-col gap-8">
          <Marca claro className="px-1 pt-1" />
          <nav aria-label="Principal" className="flex flex-col gap-1">
            {itens.map(({ para, rotulo, icone: Icone }) => (
              <NavLink
                key={para}
                to={para}
                className={({ isActive }) =>
                  `group relative flex min-h-12 items-center gap-3 rounded-xl px-4 text-[15px] font-semibold transition ${
                    isActive ? 'bg-white/15 text-white' : 'text-marca-100/80 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute -left-5 top-2.5 h-7 w-1.5 rounded-r-full bg-verde-400" aria-hidden />
                    )}
                    <Icone className={`size-5 ${isActive ? 'text-verde-300' : ''}`} aria-hidden />
                    {rotulo}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {perfil && (
          <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-3">
            <Avatar nome={perfil.nome} papel={perfil.papel} className="size-11 ring-2 ring-white/30" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{perfil.nome}</p>
              <p className="text-xs text-marca-200">{ROTULO_PAPEL[perfil.papel]}</p>
            </div>
            <button
              type="button"
              onClick={() => void sair()}
              aria-label="Sair"
              title="Sair"
              className="grid size-10 place-items-center rounded-xl text-marca-100 transition hover:bg-white/10 hover:text-white"
            >
              <LogOut className="size-5" aria-hidden />
            </button>
          </div>
        )}
      </aside>

      {/* Barra superior (celular e tablet em pé) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-tinta-200/70 bg-fundo/85 px-4 py-2.5 backdrop-blur-md lg:hidden print:hidden">
        <Marca className="[&_svg]:size-9" />
        <MenuConta />
      </header>

      <main
        key={pathname}
        className="mx-auto flex w-full max-w-6xl animate-entrada flex-col gap-6 px-4 pb-32 pt-5 sm:px-6 lg:px-10 lg:pb-14 lg:pt-10 print:p-0"
      >
        <Outlet />
      </main>

      {/* Navegação inferior (celular e tablet em pé) */}
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-tinta-200/80 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden print:hidden"
      >
        <ul className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${itens.length}, minmax(0, 1fr))` }}>
          {itens.map(({ para, rotulo, icone: Icone }) => (
            <li key={para}>
              <NavLink
                to={para}
                className={({ isActive }) =>
                  `flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
                    isActive ? 'text-marca-700' : 'text-tinta-500 hover:text-marca-700'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`grid h-8 w-14 place-items-center rounded-full transition ${
                        isActive ? 'bg-marca-100' : ''
                      }`}
                    >
                      <Icone className="size-[22px]" strokeWidth={isActive ? 2.4 : 2} aria-hidden />
                    </span>
                    {rotulo}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
