import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthProvider'
import Layout from '@/components/Layout'
import RotaProtegida from '@/components/RotaProtegida'
import DefinirSenha from '@/pages/DefinirSenha'
import EditarUsuario from '@/pages/EditarUsuario'
import Entrar from '@/pages/Entrar'
import EventoPublico from '@/pages/EventoPublico'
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
