import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthProvider'
import Layout from '@/components/Layout'
import RotaProtegida from '@/components/RotaProtegida'
import Entrar from '@/pages/Entrar'
import EventoPublico from '@/pages/EventoPublico'
import Painel from '@/pages/Painel'
import Usuarios from '@/pages/Usuarios'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Público: formulário do evento (aberto via QR code) e login */}
        <Route path="/e/:slug" element={<EventoPublico />} />
        <Route path="/entrar" element={<Entrar />} />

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
        </Route>

        <Route path="*" element={<Navigate to="/painel" replace />} />
      </Routes>
    </AuthProvider>
  )
}
