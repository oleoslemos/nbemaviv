import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import StatusEvento from '@/components/StatusEvento'
import { useAuth } from '@/hooks/useAuth'
import { listarEventos, type Evento } from '@/lib/eventos'
import { formatarDataHora } from '@/lib/formatos'

export default function Eventos() {
  const { perfil } = useAuth()
  const ehAdmin = perfil?.papel === 'administrador'
  const [eventos, setEventos] = useState<Evento[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    void listarEventos().then((resposta) => {
      if (resposta.dados === null) setErro(resposta.erro)
      else setEventos(resposta.dados)
    })
  }, [])

  if (!eventos && !erro) return <p className="text-slate-500">Carregando…</p>

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Eventos</h1>
          <p className="text-sm text-slate-600">Cada evento tem um QR code para as pessoas se cadastrarem.</p>
        </div>
        {ehAdmin && (
          <Link
            to="/eventos/novo"
            className="rounded bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            Novo evento
          </Link>
        )}
      </div>

      {erro && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>}
      {eventos?.length === 0 && (
        <p className="rounded border border-dashed border-slate-300 p-6 text-center text-slate-600">
          Nenhum evento ainda.{ehAdmin && ' Clique em “Novo evento” para criar o primeiro.'}
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {eventos?.map((e) => (
          <li key={e.id} className="rounded border border-slate-200 bg-white p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <Link to={`/eventos/${e.id}`} className="font-medium text-teal-800 underline">
                  {e.nome}
                </Link>
                {e.local && <p className="text-sm text-slate-600">{e.local}</p>}
              </div>
              <StatusEvento situacao={e.situacao} />
            </div>
            <p className="mt-2 text-sm text-slate-600">
              {formatarDataHora(e.valido_de)} até {formatarDataHora(e.valido_ate)}
            </p>
            <p className="text-sm text-slate-600">
              {e.pesquisa_nome} · {e.total_cadastros}
              {e.limite_cadastros ? ` de ${e.limite_cadastros}` : ''}{' '}
              {e.total_cadastros === 1 && !e.limite_cadastros ? 'cadastro' : 'cadastros'}
            </p>
            <div className="mt-3 flex gap-4 text-sm">
              <Link to={`/eventos/${e.id}`} className="text-teal-800 underline">
                QR code
              </Link>
              {ehAdmin && (
                <Link to={`/eventos/${e.id}/editar`} className="text-teal-800 underline">
                  Editar
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
