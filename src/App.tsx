import { Navigate, Route, Routes } from 'react-router-dom'
import EventoPublico from '@/pages/EventoPublico'

function EmConstrucao({ titulo }: { titulo: string }) {
  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-xl font-semibold">{titulo}</h1>
      <p className="mt-2 text-slate-600">Em construção.</p>
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      {/* Formulário público do evento (aberto via QR code) */}
      <Route path="/e/:slug" element={<EventoPublico />} />

      {/* Área interna (login do Supabase Auth) */}
      <Route path="/entrar" element={<EmConstrucao titulo="Entrar" />} />
      <Route path="/painel" element={<EmConstrucao titulo="Painel" />} />

      <Route path="*" element={<Navigate to="/entrar" replace />} />
    </Routes>
  )
}
