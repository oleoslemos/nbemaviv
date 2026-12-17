import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthProvider'
import Layout from '@/components/Layout'
import RotaProtegida from '@/components/RotaProtegida'
import DefinirSenha from '@/pages/DefinirSenha'
import EditarUsuario from '@/pages/EditarUsuario'
import Entrar from '@/pages/Entrar'
import EventoDetalhe from '@/pages/EventoDetalhe'
import EventoEditor from '@/pages/EventoEditor'
import EventoPublico from '@/pages/EventoPublico'
import Eventos from '@/pages/Eventos'
import NovoUsuario from '@/pages/NovoUsuario'
import Painel from '@/pages/Painel'
import Usuarios from '@/pages/Usuarios'

export default function App() {
  return (
    <AuthProvider>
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
          <Route path="/eventos" element={<Eventos />} />
          <Route
            path="/eventos/novo"
            element={
              <RotaProtegida papeis={['administrador']}>
                <EventoEditor />
              </RotaProtegida>
            }
          />
          <Route path="/eventos/:id" element={<EventoDetalhe />} />
          <Route
            path="/eventos/:id/editar"
            element={
              <RotaProtegida papeis={['administrador']}>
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
    </AuthProvider>
  )
}
