import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import QrEvento from '@/components/QrEvento'
import StatusEvento from '@/components/StatusEvento'
import { useAuth } from '@/hooks/useAuth'
import { definirEventoAtivo, listarEventos, urlPublica, type Evento } from '@/lib/eventos'
import { formatarDataHora } from '@/lib/formatos'

export default function EventoDetalhe() {
  const { id } = useParams()
  const { perfil } = useAuth()
  const ehAdmin = perfil?.papel === 'administrador'
  // undefined = carregando; null = não encontrado
  const [evento, setEvento] = useState<Evento | null | undefined>(undefined)
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)

  const carregar = useCallback(async () => {
    const resposta = await listarEventos()
    if (resposta.dados === null) setErro(resposta.erro)
    else setEvento(resposta.dados.find((e) => e.id === id) ?? null)
  }, [id])

  useEffect(() => {
    void carregar()
  }, [carregar])

  if (erro) return <p className="rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>
  if (evento === undefined) return <p className="text-slate-500">Carregando…</p>
  if (evento === null) {
    return (
      <p>
        Evento não encontrado.{' '}
        <Link to="/eventos" className="text-teal-800 underline">
          Voltar para a lista
        </Link>
      </p>
    )
  }

  async function alternarAtivo(atual: Evento) {
    if (
      atual.ativo &&
      !window.confirm('Pausar o evento? O QR code deixa de aceitar cadastros até você reativar.')
    ) {
      return
    }
    setErro(null)
    setOcupado(true)
    const resposta = await definirEventoAtivo(atual.id, !atual.ativo)
    if (resposta.erro) setErro(resposta.erro)
    else await carregar()
    setOcupado(false)
  }

  return (
    <section className="flex max-w-2xl flex-col gap-4">
      <div className="flex flex-col gap-3 print:hidden">
        <Link to="/eventos" className="w-fit text-sm text-slate-600 underline">
          ← Eventos
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h1 className="text-xl font-semibold">{evento.nome}</h1>
          <StatusEvento situacao={evento.situacao} />
        </div>

        <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[8rem_1fr]">
          {evento.local && (
            <>
              <dt className="text-slate-500">Local</dt>
              <dd>{evento.local}</dd>
            </>
          )}
          {evento.descricao && (
            <>
              <dt className="text-slate-500">Descrição</dt>
              <dd>{evento.descricao}</dd>
            </>
          )}
          <dt className="text-slate-500">Período</dt>
          <dd>
            {formatarDataHora(evento.valido_de)} até {formatarDataHora(evento.valido_ate)}
          </dd>
          <dt className="text-slate-500">Pesquisa</dt>
          <dd>{evento.pesquisa_nome}</dd>
          <dt className="text-slate-500">Cadastros</dt>
          <dd>
            {evento.total_cadastros}
            {evento.limite_cadastros ? ` de ${evento.limite_cadastros}` : ''}
          </dd>
        </dl>

        {ehAdmin && (
          <div className="flex gap-4 text-sm">
            <Link to={`/eventos/${evento.id}/editar`} className="text-teal-800 underline">
              Editar
            </Link>
            <button
              type="button"
              disabled={ocupado}
              onClick={() => void alternarAtivo(evento)}
              className={`underline disabled:opacity-60 ${evento.ativo ? 'text-red-700' : 'text-teal-800'}`}
            >
              {evento.ativo ? 'Pausar' : 'Reativar'}
            </button>
          </div>
        )}

        {evento.situacao !== 'aberto' && (
          <p className="rounded bg-amber-50 p-2 text-sm text-amber-800">
            O QR code só aceita cadastros enquanto o evento estiver aberto.
          </p>
        )}
      </div>

      <QrEvento nome={evento.nome} url={urlPublica(evento.slug)} arquivo={evento.slug} />
    </section>
  )
}
