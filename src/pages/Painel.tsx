import { Link } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

export default function Painel() {
  const { perfil } = useAuth()

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Olá, {perfil?.nome}!</h1>
      <p className="text-slate-600">
        Pesquisa de rua e contatos chegam nas próximas etapas.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link
          to="/eventos"
          className="rounded border border-slate-300 bg-white px-4 py-2 hover:bg-slate-100"
        >
          Eventos e QR codes
        </Link>
        {perfil?.papel === 'administrador' && (
          <Link
            to="/usuarios"
            className="rounded border border-slate-300 bg-white px-4 py-2 hover:bg-slate-100"
          >
            Gerenciar usuários
          </Link>
        )}
      </div>
    </section>
  )
}
