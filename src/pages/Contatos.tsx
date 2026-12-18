import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarClock, MessageCircle, Plus, Search, Trash2, UsersRound } from 'lucide-react'
import { Aviso, CabecalhoPagina, EstadoVazio, ListaEsqueleto } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useFeedback } from '@/hooks/useFeedback'
import {
  excluirContato,
  linkWhatsapp,
  listarContatos,
  podeExcluirContato,
  retornoAtrasado,
  ROTULO_RESULTADO,
  ROTULO_STATUS,
  type ContatoResumo,
} from '@/lib/contatos'
import { formatarDataHora, mascararWhatsapp, semAcento } from '@/lib/formatos'

type Filtro = 'todos' | 'novos' | 'em_contato' | 'retornos' | 'aprovados' | 'descartados'

const FILTROS: { id: Filtro; rotulo: string; vale: (c: ContatoResumo) => boolean }[] = [
  { id: 'todos', rotulo: 'Todos', vale: () => true },
  { id: 'novos', rotulo: 'Novos', vale: (c) => c.status === 'novo' },
  { id: 'em_contato', rotulo: 'Em contato', vale: (c) => c.status === 'em_contato' },
  {
    id: 'retornos',
    rotulo: 'Retornos',
    vale: (c) => !!c.proximo_contato && (c.status === 'novo' || c.status === 'em_contato'),
  },
  { id: 'aprovados', rotulo: 'Aprovados', vale: (c) => c.status === 'aprovado' || c.status === 'sincronizado' },
  { id: 'descartados', rotulo: 'Descartados', vale: (c) => c.status === 'descartado' },
]

function CartaoContato({
  contato: c,
  mostrarResponsavel,
  podeExcluir,
  onExcluir,
  ocupado,
}: {
  contato: ContatoResumo
  mostrarResponsavel: boolean
  podeExcluir: boolean
  onExcluir: (c: ContatoResumo) => void
  ocupado: boolean
}) {
  const status = ROTULO_STATUS[c.status]
  const aberto = c.status === 'novo' || c.status === 'em_contato'
  return (
    <li className="cartao relative flex flex-col overflow-hidden transition hover:ring-marca-200">
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="min-w-0 text-base font-semibold leading-snug text-tinta">
            <Link to={`/contatos/${c.id}`} className="after:absolute after:inset-0 after:content-['']">
              {c.nome_social ?? c.nome}
            </Link>
            {c.nome_social && <span className="block truncate text-xs font-normal text-tinta-600">{c.nome}</span>}
          </h2>
          <span className={`selo ${status.classe}`}>{status.rotulo}</span>
        </div>

        <p className="text-[13px] text-tinta-700">{mascararWhatsapp(c.whatsapp)}</p>
        <p className="text-xs text-tinta-600">
          {c.origem === 'evento' ? `Evento: ${c.evento_nome ?? 'removido'}` : 'Pré-cadastro (rua)'}
          {[c.bairro, c.cidade].filter(Boolean).length > 0 && ` · ${[c.bairro, c.cidade].filter(Boolean).join(', ')}`}
          {mostrarResponsavel && c.responsavel_nome && ` · ${c.responsavel_nome}`}
        </p>

        <div className="mt-auto flex flex-col gap-1.5 pt-1 text-xs text-tinta-600">
          <p>
            {c.total_followups} {c.total_followups === 1 ? 'registro' : 'registros'}
            {c.ultimo_contato_em && ` · último em ${formatarDataHora(c.ultimo_contato_em)}`}
            {c.ultimo_resultado && ` · ${ROTULO_RESULTADO[c.ultimo_resultado]}`}
          </p>
          {c.proximo_contato && aberto && (
            <p
              className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium ${
                retornoAtrasado(c.proximo_contato) ? 'bg-red-50 text-red-700' : 'bg-marca-50 text-marca-700'
              }`}
            >
              <CalendarClock className="size-3.5" aria-hidden />
              Retorno {retornoAtrasado(c.proximo_contato) ? 'atrasado' : 'em'} {formatarDataHora(c.proximo_contato)}
            </p>
          )}
        </div>
      </div>

      <div className="relative z-10 flex gap-2 border-t border-tinta-100 px-4 py-3">
        <a href={linkWhatsapp(c.whatsapp)} target="_blank" rel="noreferrer" className="btn-secundario btn-pequeno flex-1">
          <MessageCircle className="size-4" aria-hidden /> WhatsApp
        </a>
        {podeExcluir && (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => onExcluir(c)}
            aria-label={`Excluir ${c.nome}`}
            className="btn-fantasma btn-pequeno text-red-700 hover:bg-red-50"
          >
            <Trash2 className="size-4" aria-hidden /> Excluir
          </button>
        )}
      </div>
    </li>
  )
}

export default function Contatos() {
  const { perfil } = useAuth()
  const { avisar, confirmar } = useFeedback()
  const [contatos, setContatos] = useState<ContatoResumo[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [excluindo, setExcluindo] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    const r = await listarContatos()
    if (r.dados === null) setErro(r.erro)
    else {
      setErro(null)
      setContatos(r.dados)
    }
  }, [])

  useEffect(() => {
    void carregar()
  }, [carregar])

  const contagem = useMemo(
    () => Object.fromEntries(FILTROS.map((f) => [f.id, (contatos ?? []).filter(f.vale).length])) as Record<Filtro, number>,
    [contatos],
  )

  const visiveis = useMemo(() => {
    const vale = FILTROS.find((f) => f.id === filtro)?.vale ?? (() => true)
    const termo = semAcento(busca.trim())
    const digitos = busca.replace(/\D/g, '')
    return (contatos ?? []).filter(
      (c) =>
        vale(c) &&
        (!termo ||
          semAcento(`${c.nome} ${c.nome_social ?? ''} ${c.email ?? ''} ${c.bairro ?? ''} ${c.cidade ?? ''}`).includes(termo) ||
          (digitos.length >= 4 && c.whatsapp.includes(digitos))),
    )
  }, [contatos, filtro, busca])

  async function excluir(c: ContatoResumo) {
    const ok = await confirmar({
      titulo: 'Excluir este cadastro?',
      mensagem: `${c.nome_social ?? c.nome} será removido da pré-venda, junto com o histórico de contatos e as respostas da pesquisa. A exclusão não pode ser desfeita.`,
      confirmar: 'Excluir',
      perigo: true,
    })
    if (!ok) return
    setExcluindo(c.id)
    const r = await excluirContato(c.id)
    setExcluindo(null)
    if (r.erro) {
      setErro(r.erro)
      return
    }
    setErro(null)
    setContatos((atual) => atual?.filter((x) => x.id !== c.id) ?? null)
    avisar('Cadastro excluído.')
  }

  return (
    <>
      <CabecalhoPagina
        titulo="Contatos"
        descricao="Pré-venda: quem se cadastrou nos eventos e quem você cadastrou. Registre cada contato no follow-up."
        acoes={
          <Link to="/contatos/novo" className="btn-primario hidden lg:inline-flex">
            <Plus className="size-5" aria-hidden /> Novo contato
          </Link>
        }
      />

      {erro && <Aviso tom="erro">{erro}</Aviso>}

      {contatos && contatos.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="relative md:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-tinta-500" aria-hidden />
            <input
              type="search"
              className="campo pl-11"
              placeholder="Buscar por nome, WhatsApp ou bairro"
              aria-label="Buscar contato"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <div role="group" aria-label="Filtrar contatos" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            {FILTROS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filtro === f.id}
                onClick={() => setFiltro(f.id)}
                className={`flex min-h-10 shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition ${
                  filtro === f.id ? 'bg-marca-600 text-white shadow-sm' : 'bg-white text-tinta-700 ring-1 ring-inset ring-tinta-200/70 hover:bg-marca-50'
                }`}
              >
                {f.rotulo}
                <span className={filtro === f.id ? 'text-marca-100' : 'text-tinta-500'}>{contagem[f.id]}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {contatos === null && !erro && <ListaEsqueleto linhas={3} altura="h-40" />}

      {contatos?.length === 0 && (
        <EstadoVazio
          icone={UsersRound}
          titulo="Nenhum contato ainda"
          acao={
            <Link to="/contatos/novo" className="btn-primario mt-2">
              <Plus className="size-5" aria-hidden /> Cadastrar o primeiro contato
            </Link>
          }
        >
          Os cadastros feitos pelo QR code dos eventos aparecem aqui sozinhos.
        </EstadoVazio>
      )}

      {contatos && contatos.length > 0 && visiveis.length === 0 && (
        <p className="py-8 text-center text-sm text-tinta-600">Nenhum contato encontrado.</p>
      )}

      {visiveis.length > 0 && (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visiveis.map((c) => (
            <CartaoContato
              key={c.id}
              contato={c}
              mostrarResponsavel={perfil?.papel === 'administrador'}
              podeExcluir={podeExcluirContato(perfil, c)}
              onExcluir={(x) => void excluir(x)}
              ocupado={excluindo === c.id}
            />
          ))}
        </ul>
      )}

      <Link
        to="/contatos/novo"
        aria-label="Novo contato"
        className="btn-primario fixed bottom-20 right-4 z-20 size-14 rounded-full p-0 shadow-elevado lg:hidden"
      >
        <Plus className="size-6" aria-hidden />
      </Link>
    </>
  )
}
