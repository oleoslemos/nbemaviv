import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { CalendarDays, ContactRound, House, LogOut, PanelLeftClose, PanelLeftOpen, Users, type LucideIcon } from 'lucide-react'
import Marca, { Folhas } from '@/components/Marca'
import { Avatar } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { ehAdmin, ROTULO_PAPEL } from '@/types'

type Item = { para: string; rotulo: string; icone: LucideIcon }

const CHAVE_MENU = 'bemaviv-menu-recolhido'

/** Lembra, neste navegador, se o menu lateral está recolhido. */
function useMenuRecolhido() {
  const [recolhido, setRecolhido] = useState(() => {
    try {
      return localStorage.getItem(CHAVE_MENU) === '1'
    } catch {
      return false
    }
  })
  const alternar = () =>
    setRecolhido((v) => {
      try {
        localStorage.setItem(CHAVE_MENU, v ? '0' : '1')
      } catch {
        /* sem armazenamento: vale só nesta visita */
      }
      return !v
    })
  return [recolhido, alternar] as const
}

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
        <Avatar nome={perfil.nome} papel={perfil.papel} className="size-9" />
      </button>
      {aberto && (
        <div className="absolute right-0 top-12 z-50 w-60 animate-surgir rounded-xl bg-white p-1.5 shadow-elevado ring-1 ring-tinta-200">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold text-tinta">{perfil.nome}</p>
            <p className="text-xs text-tinta-600">{ROTULO_PAPEL[perfil.papel]}</p>
          </div>
          <button
            type="button"
            onClick={() => void sair()}
            className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-sm font-medium text-red-700 hover:bg-red-50"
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
  const [recolhido, alternarMenu] = useMenuRecolhido()

  const itens: Item[] = [
    { para: '/painel', rotulo: 'Início', icone: House },
    { para: '/eventos', rotulo: 'Eventos', icone: CalendarDays },
    { para: '/contatos', rotulo: 'Pré-cadastros', icone: ContactRound },
    ...(ehAdmin(perfil) ? [{ para: '/usuarios', rotulo: 'Usuários', icone: Users }] : []),
  ]

  return (
    <div className={`min-h-dvh transition-[padding] duration-200 print:pl-0 ${recolhido ? 'lg:pl-[68px]' : 'lg:pl-60'}`}>
      {/* Barra lateral (computador e tablet na horizontal) */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden flex-col justify-between border-r border-tinta-200/70 bg-white py-6 transition-[width] duration-200 lg:flex print:hidden ${
          recolhido ? 'w-[68px] px-3' : 'w-60 px-4'
        }`}
      >
        <div className="flex flex-col gap-8">
          <div className={`flex items-center ${recolhido ? 'flex-col gap-3' : 'justify-between'}`}>
            <NavLink to="/painel" aria-label="Início" className={recolhido ? '' : 'px-2'}>
              {recolhido ? <Folhas className="size-9" /> : <Marca className="h-16" />}
            </NavLink>
            <button
              type="button"
              onClick={alternarMenu}
              aria-label={recolhido ? 'Expandir menu' : 'Recolher menu'}
              title={recolhido ? 'Expandir menu' : 'Recolher menu'}
              aria-expanded={!recolhido}
              className="grid size-8 shrink-0 place-items-center rounded-lg text-tinta-500 transition hover:bg-tinta-100 hover:text-marca-700"
            >
              {recolhido ? <PanelLeftOpen className="size-[18px]" aria-hidden /> : <PanelLeftClose className="size-[18px]" aria-hidden />}
            </button>
          </div>
          <nav aria-label="Principal" className="flex flex-col gap-0.5">
            {itens.map(({ para, rotulo, icone: Icone }) => (
              <NavLink
                key={para}
                to={para}
                title={recolhido ? rotulo : undefined}
                aria-label={recolhido ? rotulo : undefined}
                className={({ isActive }) =>
                  `relative flex min-h-10 items-center rounded-lg text-sm ${recolhido ? 'justify-center' : 'gap-3 px-3'} font-medium transition ${
                    isActive ? 'bg-marca-50 text-marca-700' : 'text-tinta-600 hover:bg-tinta-100/70 hover:text-tinta'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className={`absolute top-2.5 h-5 w-1 rounded-r-full bg-verde-500 ${recolhido ? '-left-3' : '-left-4'}`} aria-hidden />
                    )}
                    <Icone className="size-[18px]" strokeWidth={isActive ? 2.2 : 1.8} aria-hidden />
                    {!recolhido && rotulo}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {perfil && (
          <div className={`flex border-t border-tinta-100 pt-4 ${recolhido ? 'flex-col items-center gap-2' : 'items-center gap-2.5'}`}>
            <Avatar nome={perfil.nome} papel={perfil.papel} className="size-9" />
            {!recolhido && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-tinta">{perfil.nome}</p>
                <p className="text-xs text-tinta-600">{ROTULO_PAPEL[perfil.papel]}</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => void sair()}
              aria-label="Sair"
              title="Sair"
              className="grid size-9 place-items-center rounded-lg text-tinta-500 transition hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="size-[18px]" aria-hidden />
            </button>
          </div>
        )}
      </aside>

      {/* Barra superior (celular e tablet em pé) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-tinta-200/60 bg-white/85 px-4 py-2 backdrop-blur-md lg:hidden print:hidden">
        <NavLink to="/painel" aria-label="Início">
          <Marca className="h-11" />
        </NavLink>
        <MenuConta />
      </header>

      <main
        key={pathname}
        className="mx-auto flex w-full max-w-5xl animate-entrada flex-col gap-5 px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8 print:p-0"
      >
        <Outlet />
      </main>

      {/* Navegação inferior (celular e tablet em pé) */}
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-tinta-200/70 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden print:hidden"
      >
        <ul className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${itens.length}, minmax(0, 1fr))` }}>
          {itens.map(({ para, rotulo, icone: Icone }) => (
            <li key={para}>
              <NavLink
                to={para}
                className={({ isActive }) =>
                  `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition ${
                    isActive ? 'text-marca-700' : 'text-tinta-500 hover:text-marca-700'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`grid h-7 w-12 place-items-center rounded-full transition ${isActive ? 'bg-marca-50' : ''}`}
                    >
                      <Icone className="size-5" strokeWidth={isActive ? 2.2 : 1.8} aria-hidden />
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
