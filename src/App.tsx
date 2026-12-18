import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthProvider'
import Carregando from '@/components/Carregando'
import Layout from '@/components/Layout'
import RotaProtegida from '@/components/RotaProtegida'
import Entrar from '@/pages/Entrar'

// Cada tela vira um pedaço separado: o celular baixa só o que vai usar.
const ContatoDetalhe = lazy(() => import('@/pages/ContatoDetalhe'))
const Contatos = lazy(() => import('@/pages/Contatos'))
const DefinirSenha = lazy(() => import('@/pages/DefinirSenha'))
const EditarUsuario = lazy(() => import('@/pages/EditarUsuario'))
const EventoDetalhe = lazy(() => import('@/pages/EventoDetalhe'))
const EventoEditor = lazy(() => import('@/pages/EventoEditor'))
const EventoPublico = lazy(() => import('@/pages/EventoPublico'))
const Eventos = lazy(() => import('@/pages/Eventos'))
const NovoContato = lazy(() => import('@/pages/NovoContato'))
const NovoUsuario = lazy(() => import('@/pages/NovoUsuario'))
const Painel = lazy(() => import('@/pages/Painel'))
const Usuarios = lazy(() => import('@/pages/Usuarios'))

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<Carregando />}>
      <Routes>
        {/* Público: formulário do evento (aberto via QR code) e login */}
        <Route path="/e/:slug" element={<EventoPublico />} />
        <Route path="/entrar" element={<Entrar />} />
        {/* Link enviado pelo administrador para a pessoa criar a própria senha */}
        <Route path="/definir-senha" element={<DefinirSenha />} />

        {/* Área interna: exige login e perfil ativo */}
        <Route
          element={
            <RotaProtegida>
              <Layout />
            </RotaProtegida>
          }
        >
          <Route path="/painel" element={<Painel />} />
          <Route path="/contatos" element={<Contatos />} />
          <Route path="/contatos/novo" element={<NovoContato />} />
          <Route path="/contatos/:id" element={<ContatoDetalhe />} />
          <Route path="/eventos" element={<Eventos />} />
          <Route
            path="/eventos/novo"
            element={
              <RotaProtegida papeis={['administrador', 'distribuidor']}>
                <EventoEditor />
              </RotaProtegida>
            }
          />
          <Route path="/eventos/:id" element={<EventoDetalhe />} />
          <Route
            path="/eventos/:id/editar"
            element={
              <RotaProtegida papeis={['administrador', 'distribuidor']}>
                <EventoEditor />
              </RotaProtegida>
            }
          />
          <Route
            path="/usuarios"
            element={
              <RotaProtegida papeis={['administrador']}>
                <Usuarios />
              </RotaProtegida>
            }
          />
          <Route
            path="/usuarios/:id/editar"
            element={
              <RotaProtegida papeis={['administrador']}>
                <EditarUsuario />
              </RotaProtegida>
            }
          />
          <Route
            path="/usuarios/novo"
            element={
              <RotaProtegida papeis={['administrador']}>
                <NovoUsuario />
              </RotaProtegida>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/painel" replace />} />
      </Routes>
      </Suspense>
    </AuthProvider>
  )
}
