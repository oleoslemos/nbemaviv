import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CalendarDays, ClipboardList, MapPin, Pause, Pencil, Play, Trash2, UserRound, Users, type LucideIcon } from 'lucide-react'
import QrEvento from '@/components/QrEvento'
import StatusEvento from '@/components/StatusEvento'
import { Aviso, CabecalhoPagina, Esqueleto } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useEventos } from '@/hooks/useEventos'
import { useFeedback } from '@/hooks/useFeedback'
import { definirEventoAtivo, excluirEvento, podeEditarEvento, urlPublica, type Evento } from '@/lib/eventos'
import { formatarDataHora } from '@/lib/formatos'

function Linha({ icone: Icone, rotulo, children }: { icone: LucideIcon; rotulo: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-marca-50 text-marca-700">
        <Icone className="size-[18px]" aria-hidden />
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-semibold uppercase tracking-wide text-tinta-500">{rotulo}</dt>
        <dd className="text-[15px] font-medium text-tinta">{children}</dd>
      </div>
    </div>
  )
}

export default function EventoDetalhe() {
  const { id } = useParams()
  const navegar = useNavigate()
  const { perfil } = useAuth()
  const { avisar, confirmar } = useFeedback()
  const { eventos, erro, recarregar } = useEventos()
  const [ocupado, setOcupado] = useState(false)
  const [erroAcao, setErroAcao] = useState<string | null>(null)

  if (erro) return <Aviso tom="erro">{erro}</Aviso>
  if (eventos === null) {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <Esqueleto className="h-72 rounded-xl lg:order-first" />
        <Esqueleto className="h-96 rounded-xl" />
      </div>
    )
  }

  const evento = eventos.find((e) => e.id === id)
  if (!evento) {
    return (
      <>
        <CabecalhoPagina titulo="Evento não encontrado" voltar={{ para: '/eventos', rotulo: 'Eventos' }} />
        <Aviso tom="atencao">Este evento não existe ou foi removido.</Aviso>
      </>
    )
  }

  const podeEditar = podeEditarEvento(perfil, evento)

  async function alternarAtivo(atual: Evento) {
    if (atual.ativo) {
      const ok = await confirmar({
        titulo: 'Pausar o evento?',
        mensagem: 'O QR code deixa de aceitar cadastros até você reativar. QR codes já impressos continuam valendo.',
        confirmar: 'Pausar',
        perigo: true,
      })
      if (!ok) return
    }
    setErroAcao(null)
    setOcupado(true)
    const resposta = await definirEventoAtivo(atual.id, !atual.ativo)
    if (resposta.erro) setErroAcao(resposta.erro)
    else {
      await recarregar()
      avisar(atual.ativo ? 'Evento pausado.' : 'Evento reativado.')
    }
    setOcupado(false)
  }

  async function excluir(atual: Evento) {
    const n = atual.total_cadastros
    const ok = await confirmar({
      titulo: 'Excluir o evento?',
      mensagem:
        (n > 0
          ? `Os ${n} ${n === 1 ? 'cadastro recebido continua' : 'cadastros recebidos continuam'} na lista de contatos. `
          : '') +
        'O QR code deixa de funcionar e a exclusão não pode ser desfeita. Se só quer parar de receber cadastros, use Pausar.',
      confirmar: 'Excluir',
      perigo: true,
    })
    if (!ok) return
    setErroAcao(null)
    setOcupado(true)
    const resposta = await excluirEvento(atual.id)
    if (resposta.erro) {
      setErroAcao(resposta.erro)
      setOcupado(false)
      return
    }
    avisar('Evento excluído.')
    navegar('/eventos', { replace: true })
  }

  const limite = evento.limite_cadastros

  return (
    <>
      <CabecalhoPagina
        titulo={evento.nome}
        selo={<StatusEvento situacao={evento.situacao} />}
        voltar={{ para: '/eventos', rotulo: 'Eventos' }}
        acoes={
          podeEditar && (
            <>
              <Link to={`/eventos/${evento.id}/editar`} className="btn-secundario">
                <Pencil className="size-4" aria-hidden /> Editar
              </Link>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => void alternarAtivo(evento)}
                className={evento.ativo ? 'btn-perigo' : 'btn-destaque'}
              >
                {evento.ativo ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
                {evento.ativo ? 'Pausar' : 'Reativar'}
              </button>
              <button type="button" disabled={ocupado} onClick={() => void excluir(evento)} className="btn-fantasma text-red-700 hover:bg-red-50">
                <Trash2 className="size-4" aria-hidden /> Excluir
              </button>
            </>
          )
        }
      />

      {erroAcao && <Aviso tom="erro">{erroAcao}</Aviso>}
      {evento.situacao !== 'aberto' && (
        <Aviso tom="atencao">O QR code só aceita cadastros enquanto o evento estiver aberto.</Aviso>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        {/* No celular o QR code vem primeiro: é o que mais se usa. */}
        <div className="order-first lg:order-last lg:sticky lg:top-8">
          <QrEvento nome={evento.nome} url={urlPublica(evento.slug)} arquivo={evento.slug} />
        </div>

        <section aria-label="Informações do evento" className="cartao flex flex-col gap-5 p-5 sm:p-7 print:hidden">
          {evento.descricao && <p className="leading-relaxed text-tinta-700">{evento.descricao}</p>}
          <dl className="flex flex-col gap-4">
            {evento.local && (
              <Linha icone={MapPin} rotulo="Local">
                {evento.local}
              </Linha>
            )}
            <Linha icone={CalendarDays} rotulo="Período de cadastro">
              {formatarDataHora(evento.valido_de)} até {formatarDataHora(evento.valido_ate)}
            </Linha>
            <Linha icone={ClipboardList} rotulo="Pesquisa aplicada">
              {evento.pesquisa_nome}
            </Linha>
            <Linha icone={Users} rotulo="Cadastros recebidos">
              {evento.total_cadastros}
              {limite ? ` de ${limite}` : ''}
            </Linha>
            {evento.criado_por_nome && (
              <Linha icone={UserRound} rotulo="Criado por">
                {evento.criado_por_nome}
              </Linha>
            )}
          </dl>
        </section>
      </div>
    </>
  )
}
