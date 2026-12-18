import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BellRing, CalendarClock, MapPin, MessageCircle, QrCode, Search, Trash2, Users } from 'lucide-react'
import SeloStatus from '@/components/StatusContato'
import { Aviso, CabecalhoPagina, EstadoVazio, ListaEsqueleto } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useContatos } from '@/hooks/useContatos'
import { useFeedback } from '@/hooks/useFeedback'
import { excluirContato, linkWhatsapp, ORDEM_STATUS, podeExcluirContato, STATUS, type ContatoLista, type StatusContato } from '@/lib/contatos'
import { formatarDataHora, mascararWhatsapp, semAcento } from '@/lib/formatos'

type Filtro = 'todos' | StatusContato

function CartaoContato({ c, aoExcluir, ocupado }: { c: ContatoLista; aoExcluir?: (c: ContatoLista) => void; ocupado: boolean }) {
  const local = [c.bairro, c.cidade].filter(Boolean).join(', ')
  return (
    <li className="cartao flex items-stretch overflow-hidden transition hover:ring-marca-200">
      <Link to={`/contatos/${c.id}`} className="flex min-w-0 flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold leading-snug text-tinta">{c.nome}</p>
            <p className="text-[13px] text-tinta-600">{mascararWhatsapp(c.whatsapp)}</p>
          </div>
          <SeloStatus status={c.status} />
        </div>
        <ul className="flex flex-col gap-1 text-[13px] text-tinta-600">
          {c.agendado_para && (
            <li className="flex items-center gap-2">
              <CalendarClock className="size-4 shrink-0 text-sky-700" aria-hidden /> Agendado: {formatarDataHora(c.agendado_para)}
            </li>
          )}
          {c.proximo_contato_em && (
            <li className="flex items-center gap-2">
              <BellRing className="size-4 shrink-0 text-amber-700" aria-hidden /> Retornar: {formatarDataHora(c.proximo_contato_em)}
            </li>
          )}
          {local && (
            <li className="flex items-center gap-2">
              <MapPin className="size-4 shrink-0 text-tinta-400" aria-hidden /> <span className="truncate">{local}</span>
            </li>
          )}
          <li className="flex items-center gap-2">
            <QrCode className="size-4 shrink-0 text-tinta-400" aria-hidden />
            <span className="truncate">
              {c.origem === 'evento' ? (c.evento_nome ?? 'Evento excluído') : 'Pesquisa de rua'}
              {!c.pode_editar && c.responsavel_nome ? ` · ${c.responsavel_nome}` : ''}
            </span>
          </li>
        </ul>
      </Link>
      <div className="flex w-14 shrink-0 flex-col border-l border-tinta-100">
        <a
          href={linkWhatsapp(c.whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Abrir WhatsApp de ${c.nome}`}
          title="Abrir WhatsApp"
          className="grid flex-1 place-items-center text-verde-700 transition hover:bg-verde-50"
        >
          <MessageCircle className="size-6" aria-hidden />
        </a>
        {aoExcluir && (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => aoExcluir(c)}
            aria-label={`Excluir ${c.nome}`}
            title="Excluir pré-cadastro"
            className="grid h-12 place-items-center border-t border-tinta-100 text-red-700 transition hover:bg-red-50 disabled:opacity-60"
          >
            <Trash2 className="size-5" aria-hidden />
          </button>
        )}
      </div>
    </li>
  )
}

export default function Contatos() {
  const { perfil } = useAuth()
  const { avisar, confirmar } = useFeedback()
  const { contatos, erro, recarregar } = useContatos()
  const [erroAcao, setErroAcao] = useState<string | null>(null)
  const [excluindo, setExcluindo] = useState<string | null>(null)
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')

  const contagem = useMemo(() => {
    const m: Record<string, number> = { todos: contatos?.length ?? 0 }
    for (const s of ORDEM_STATUS) m[s] = 0
    for (const c of contatos ?? []) m[c.status] = (m[c.status] ?? 0) + 1
    return m
  }, [contatos])

  const visiveis = useMemo(() => {
    const termo = semAcento(busca.trim().toLowerCase())
    const digitos = busca.replace(/\D/g, '')
    return (contatos ?? []).filter((c) => {
      if (filtro !== 'todos' && c.status !== filtro) return false
      if (!termo) return true
      return (
        semAcento(`${c.nome} ${c.nome_social ?? ''} ${c.bairro ?? ''} ${c.cidade ?? ''}`.toLowerCase()).includes(termo) ||
        (digitos.length >= 3 && c.whatsapp.includes(digitos))
      )
    })
  }, [contatos, busca, filtro])

  async function excluir(c: ContatoLista) {
    const ok = await confirmar({
      titulo: 'Excluir este pré-cadastro?',
      mensagem: `${c.nome} será removido da pré-venda, junto com o histórico de contatos e as respostas da pesquisa. A exclusão não pode ser desfeita. Se a pessoa só não tem interesse, mude a etapa para "Sem interesse".`,
      confirmar: 'Excluir',
      perigo: true,
    })
    if (!ok) return
    setErroAcao(null)
    setExcluindo(c.id)
    const r = await excluirContato(c.id)
    setExcluindo(null)
    if (r.erro) return setErroAcao(r.erro)
    avisar('Pré-cadastro excluído.')
    await recarregar()
  }

  const filtros: { id: Filtro; rotulo: string }[] = [
    { id: 'todos', rotulo: 'Todos' },
    ...ORDEM_STATUS.map((s) => ({ id: s as Filtro, rotulo: STATUS[s].curto })),
  ]

  return (
    <>
      <CabecalhoPagina titulo="Pré-venda" descricao="Pessoas que responderam a pesquisa. Acompanhe cada uma até virar cliente." />

      {(erro ?? erroAcao) && <Aviso tom="erro">{erro ?? erroAcao}</Aviso>}

      <div className="flex flex-col gap-3">
        <div className="relative md:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-tinta-400" aria-hidden />
          <input
            type="search"
            className="campo pl-10"
            placeholder="Buscar por nome, telefone ou bairro"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            aria-label="Buscar pré-cadastro"
          />
        </div>
        <div role="group" aria-label="Filtrar por etapa" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
          {filtros.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filtro === f.id}
              onClick={() => setFiltro(f.id)}
              className={`flex min-h-14 min-w-[4.75rem] shrink-0 flex-col items-center justify-center rounded-xl px-2.5 py-1.5 transition ${
                filtro === f.id ? 'bg-marca-600 text-white shadow-sm' : 'bg-white text-tinta-700 ring-1 ring-inset ring-tinta-200/70 hover:bg-marca-50'
              }`}
            >
              <span className="text-lg font-semibold leading-none">{contagem[f.id] ?? 0}</span>
              <span className={`mt-1 text-[11px] font-medium leading-none ${filtro === f.id ? 'text-marca-100' : 'text-tinta-600'}`}>{f.rotulo}</span>
            </button>
          ))}
        </div>
      </div>

      {contatos === null && !erro && <ListaEsqueleto linhas={3} altura="h-32" />}

      {contatos && visiveis.length === 0 && (
        <EstadoVazio icone={Users} titulo={contatos.length === 0 ? 'Nenhum pré-cadastro ainda' : 'Nada encontrado'}>
          {contatos.length === 0
            ? 'Quando alguém responder o formulário de um evento, aparece aqui.'
            : 'Tente outra busca ou outra etapa.'}
        </EstadoVazio>
      )}

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {visiveis.map((c) => (
          <CartaoContato key={c.id} c={c} ocupado={excluindo === c.id} aoExcluir={podeExcluirContato(perfil, c) ? (x) => void excluir(x) : undefined} />
        ))}
      </ul>
    </>
  )
}
