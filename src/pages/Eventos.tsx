import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, ClipboardList, MapPin, Pencil, Plus, QrCode, Search, Users } from 'lucide-react'
import StatusEvento from '@/components/StatusEvento'
import { Aviso, CabecalhoPagina, EstadoVazio, ListaEsqueleto } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useEventos } from '@/hooks/useEventos'
import { podeEditarEvento, type Evento, type SituacaoEvento } from '@/lib/eventos'
import { formatarPeriodo, semAcento } from '@/lib/formatos'
import { podeCriarEventos } from '@/types'

type Filtro = 'todos' | 'abertos' | 'breve' | 'encerrados'

const FILTROS: { id: Filtro; rotulo: string; situacoes?: SituacaoEvento[] }[] = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'abertos', rotulo: 'Abertos', situacoes: ['aberto'] },
  { id: 'breve', rotulo: 'Em breve', situacoes: ['nao_iniciado'] },
  { id: 'encerrados', rotulo: 'Encerrados', situacoes: ['encerrado', 'inativo', 'lotado'] },
]

const BARRA: Record<SituacaoEvento, string> = {
  aberto: 'bg-verde-500',
  lotado: 'bg-amber-400',
  nao_iniciado: 'bg-marca-300',
  encerrado: 'bg-tinta-300',
  inativo: 'bg-tinta-300',
}

function Progresso({ total, limite }: { total: number; limite: number | null }) {
  if (!limite) {
    return (
      <p className="flex items-center gap-2 text-sm font-medium text-tinta">
        <Users className="size-4 text-tinta-500" aria-hidden />
        {total} {total === 1 ? 'cadastro' : 'cadastros'}
      </p>
    )
  }
  const pct = Math.min(100, Math.round((total / limite) * 100))
  return (
    <div>
      <div className="flex items-center justify-between text-[13px] font-medium">
        <span>
          {total} de {limite} cadastros
        </span>
        <span className="text-tinta-600">{pct}%</span>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-tinta-100"
      >
        <div
          className={`h-full rounded-full transition-all ${pct >= 100 ? 'bg-amber-500' : 'bg-verde-500'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

function CartaoEvento({ evento: e, podeEditar }: { evento: Evento; podeEditar: boolean }) {
  return (
    <li className="cartao group relative flex flex-col overflow-hidden transition hover:ring-marca-200">
      <span aria-hidden className={`pointer-events-none absolute inset-y-0 left-0 z-20 w-1 ${BARRA[e.situacao]}`} />
      <div className="flex flex-1 flex-col gap-2.5 p-4 pl-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-base font-semibold leading-snug text-tinta">
            {/* Link esticado: o cartão inteiro abre o evento */}
            <Link to={`/eventos/${e.id}`} className="after:absolute after:inset-0 after:content-['']">
              {e.nome}
            </Link>
          </h2>
          <StatusEvento situacao={e.situacao} />
        </div>

        <ul className="flex flex-col gap-1.5 text-[13px] text-tinta-600">
          {e.local && (
            <li className="flex items-center gap-2">
              <MapPin className="size-4 shrink-0 text-tinta-500" aria-hidden />
              <span className="truncate">{e.local}</span>
            </li>
          )}
          <li className="flex items-center gap-2">
            <CalendarDays className="size-4 shrink-0 text-tinta-500" aria-hidden />
            {formatarPeriodo(e.valido_de, e.valido_ate)}
          </li>
          <li className="flex items-center gap-2">
            <ClipboardList className="size-4 shrink-0 text-tinta-500" aria-hidden />
            <span className="truncate">{e.pesquisa_nome}</span>
          </li>
        </ul>

        <div className="mt-auto pt-1">
          <Progresso total={e.total_cadastros} limite={e.limite_cadastros} />
        </div>
      </div>

      <div className="relative z-10 flex border-t border-tinta-100 px-4 py-3 pl-5">
        <div className="flex w-full gap-2 sm:justify-end">
          {podeEditar && (
            <Link to={`/eventos/${e.id}/editar`} className="btn-fantasma btn-pequeno flex-1 sm:flex-none" aria-label={`Editar ${e.nome}`}>
              <Pencil className="size-4" aria-hidden /> Editar
            </Link>
          )}
          <Link to={`/eventos/${e.id}`} className="btn-secundario btn-pequeno flex-1 sm:flex-none">
            <QrCode className="size-4" aria-hidden /> QR code
          </Link>
        </div>
      </div>
    </li>
  )
}

export default function Eventos() {
  const { perfil } = useAuth()
  const { eventos, erro } = useEventos()
  const podeCriar = podeCriarEventos(perfil)
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')

  const contagem = useMemo(() => {
    const por = (f: Filtro) => {
      const situacoes = FILTROS.find((x) => x.id === f)?.situacoes
      return eventos?.filter((e) => !situacoes || situacoes.includes(e.situacao)).length ?? 0
    }
    return Object.fromEntries(FILTROS.map((f) => [f.id, por(f.id)])) as Record<Filtro, number>
  }, [eventos])

  const visiveis = useMemo(() => {
    const situacoes = FILTROS.find((f) => f.id === filtro)?.situacoes
    const termo = semAcento(busca.trim())
    return (eventos ?? []).filter(
      (e) =>
        (!situacoes || situacoes.includes(e.situacao)) &&
        (!termo || semAcento(`${e.nome} ${e.local ?? ''} ${e.pesquisa_nome}`).includes(termo)),
    )
  }, [eventos, filtro, busca])

  const botaoNovo = podeCriar && (
    <Link to="/eventos/novo" className="btn-primario hidden lg:inline-flex">
      <Plus className="size-5" aria-hidden /> Novo evento
    </Link>
  )

  return (
    <>
      <CabecalhoPagina
        titulo="Eventos"
        descricao="Cada evento tem um QR code para as pessoas se cadastrarem."
        acoes={botaoNovo}
      />

      {erro && <Aviso tom="erro">{erro}</Aviso>}

      {eventos && eventos.length > 0 && (
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative md:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-tinta-500" aria-hidden />
            <input
              type="search"
              className="campo pl-11"
              placeholder="Buscar evento"
              aria-label="Buscar evento"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <div role="group" aria-label="Filtrar por situação" className="grid grid-cols-4 gap-2 md:w-[24rem]">
            {FILTROS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filtro === f.id}
                onClick={() => setFiltro(f.id)}
                className={`flex min-h-14 flex-col items-center justify-center rounded-xl px-1 py-1.5 transition ${
                  filtro === f.id ? 'bg-marca-600 text-white shadow-sm' : 'bg-white text-tinta-700 ring-1 ring-inset ring-tinta-200/70 hover:bg-marca-50'
                }`}
              >
                <span className="text-lg font-semibold leading-none">{contagem[f.id]}</span>
                <span className={`mt-1 text-[11px] font-medium leading-none ${filtro === f.id ? 'text-marca-100' : 'text-tinta-600'}`}>{f.rotulo}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {eventos === null && !erro && <ListaEsqueleto linhas={3} altura="h-52" />}

      {eventos?.length === 0 && (
        <EstadoVazio
          icone={QrCode}
          titulo="Nenhum evento ainda"
          acao={
            podeCriar ? (
              <Link to="/eventos/novo" className="btn-primario mt-2">
                <Plus className="size-5" aria-hidden /> Criar o primeiro evento
              </Link>
            ) : undefined
          }
        >
          {podeCriar
            ? 'Crie um evento para gerar o QR code de cadastro.'
            : 'Quando um evento for criado, ele aparece aqui.'}
        </EstadoVazio>
      )}

      {eventos && eventos.length > 0 && visiveis.length === 0 && (
        <EstadoVazio icone={Search} titulo="Nada encontrado">
          Tente outro nome ou mude o filtro.
        </EstadoVazio>
      )}

      {visiveis.length > 0 && (
        <ul className="grid grid-cols-1 gap-3 pb-16 sm:grid-cols-2 sm:gap-4 lg:pb-0 xl:grid-cols-3">
          {visiveis.map((e) => (
            <CartaoEvento key={e.id} evento={e} podeEditar={podeEditarEvento(perfil, e)} />
          ))}
        </ul>
      )}

      {podeCriar && (
        <Link
          to="/eventos/novo"
          aria-label="Novo evento"
          title="Novo evento"
          className="btn-destaque fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-20 size-14 min-h-0 rounded-full p-0 shadow-elevado lg:hidden print:hidden"
        >
          <Plus className="size-7" strokeWidth={2.2} aria-hidden />
        </Link>
      )}
    </>
  )
}
