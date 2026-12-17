import { Link } from 'react-router-dom'
import {
  CalendarCheck,
  CalendarDays,
  ChevronRight,
  Database,
  MapPinned,
  Plus,
  QrCode,
  Sparkles,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Folhas } from '@/components/Marca'
import StatusEvento from '@/components/StatusEvento'
import { Aviso, Esqueleto } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useEventos } from '@/hooks/useEventos'
import { formatarPeriodo, primeiroNome, saudacao } from '@/lib/formatos'
import { ehAdmin, podeCriarEventos } from '@/types'

function Indicador({
  icone: Icone,
  valor,
  rotulo,
  cor,
}: {
  icone: LucideIcon
  valor: number | null
  rotulo: string
  cor: string
}) {
  return (
    <div className="cartao flex flex-col gap-2 p-3.5 sm:p-4">
      <span className={`grid size-8 place-items-center rounded-lg ${cor}`}>
        <Icone className="size-4" aria-hidden />
      </span>
      {valor === null ? (
        <Esqueleto className="h-7 w-10" />
      ) : (
        <p className="text-2xl font-semibold leading-none tracking-tight text-tinta">{valor}</p>
      )}
      <p className="text-xs font-medium text-tinta-600">{rotulo}</p>
    </div>
  )
}

function Atalho({
  para,
  icone: Icone,
  titulo,
  descricao,
}: {
  para: string
  icone: LucideIcon
  titulo: string
  descricao: string
}) {
  return (
    <Link
      to={para}
      className="cartao group flex items-center gap-3.5 p-3.5 transition hover:ring-marca-200"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-marca-50 text-marca-700">
        <Icone className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-tinta">{titulo}</span>
        <span className="block text-[13px] text-tinta-600">{descricao}</span>
      </span>
      <ChevronRight className="size-4 text-tinta-400 transition group-hover:translate-x-0.5 group-hover:text-marca-600" aria-hidden />
    </Link>
  )
}

export default function Painel() {
  const { perfil } = useAuth()
  const { eventos, erro } = useEventos()
  const podeCriar = podeCriarEventos(perfil)

  const abertos = eventos?.filter((e) => e.situacao === 'aberto') ?? []
  const totalCadastros = eventos?.reduce((soma, e) => soma + e.total_cadastros, 0) ?? 0

  return (
    <>
      <section className="cartao relative overflow-hidden bg-gradient-to-br from-marca-50/80 via-white to-verde-50/70 p-5 sm:p-6">
        <Folhas className="pointer-events-none absolute -right-2 -top-1 h-28 w-28 opacity-80 sm:right-6 sm:top-2 sm:h-36 sm:w-36" />
        <div className="relative flex flex-col gap-4 pr-16 sm:max-w-[65%] sm:pr-0">
          <div>
            <p className="flex items-center gap-1.5 text-[13px] font-medium text-marca-700">
              <Sparkles className="size-3.5 text-verde-600" aria-hidden /> {saudacao()}
            </p>
            <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-tinta sm:text-2xl">
              Olá, {primeiroNome(perfil?.nome ?? '')}!
            </h1>
            <p className="mt-1 text-sm text-tinta-600">
              {eventos === null
                ? 'Carregando seus eventos…'
                : abertos.length > 0
                  ? `Você tem ${abertos.length} ${abertos.length === 1 ? 'evento aberto' : 'eventos abertos'} recebendo cadastros agora.`
                  : 'Nenhum evento aberto no momento.'}
            </p>
          </div>
          <Link to={podeCriar ? '/eventos/novo' : '/eventos'} className="btn-primario w-fit">
            {podeCriar ? <Plus className="size-4" aria-hidden /> : <CalendarDays className="size-4" aria-hidden />}
            {podeCriar ? 'Novo evento' : 'Ver eventos'}
          </Link>
        </div>
      </section>

      {erro && <Aviso tom="erro">{erro}</Aviso>}

      <section aria-label="Resumo" className="grid grid-cols-3 gap-3">
        <Indicador icone={CalendarCheck} valor={eventos ? abertos.length : null} rotulo="Abertos agora" cor="bg-verde-100 text-verde-700" />
        <Indicador icone={Users} valor={eventos ? totalCadastros : null} rotulo="Cadastros" cor="bg-marca-100 text-marca-700" />
        <Indicador icone={CalendarDays} valor={eventos ? eventos.length : null} rotulo="Eventos no total" cor="bg-tinta-100 text-tinta-700" />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section aria-labelledby="titulo-abertos" className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 id="titulo-abertos" className="text-base font-semibold">
              Eventos abertos
            </h2>
            <Link to="/eventos" className="text-[13px] font-medium text-marca-700 hover:underline">
              Ver todos
            </Link>
          </div>

          {eventos === null && !erro && (
            <div className="flex flex-col gap-3">
              <Esqueleto className="h-20 rounded-xl" />
              <Esqueleto className="h-20 rounded-xl" />
            </div>
          )}

          {eventos && abertos.length === 0 && (
            <div className="cartao flex flex-col items-start gap-3 p-5">
              <p className="text-tinta-600">Quando um evento estiver aberto, ele aparece aqui com atalho para o QR code.</p>
              {podeCriar && (
                <Link to="/eventos/novo" className="btn-primario btn-pequeno">
                  <Plus className="size-4" aria-hidden /> Criar evento
                </Link>
              )}
            </div>
          )}

          <ul className="flex flex-col gap-3">
            {abertos.slice(0, 4).map((e) => (
              <li key={e.id}>
                <Link
                  to={`/eventos/${e.id}`}
                  className="cartao group flex items-center gap-3.5 p-3.5 transition hover:ring-marca-200"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-verde-100 text-verde-700">
                    <QrCode className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{e.nome}</span>
                    <span className="block truncate text-[13px] text-tinta-600">{formatarPeriodo(e.valido_de, e.valido_ate)}</span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <StatusEvento situacao={e.situacao} />
                    <span className="text-xs text-tinta-600">
                      {e.total_cadastros} {e.total_cadastros === 1 ? 'cadastro' : 'cadastros'}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="titulo-atalhos" className="flex flex-col gap-3">
          <h2 id="titulo-atalhos" className="text-base font-semibold">
            Atalhos
          </h2>
          <Atalho para="/eventos" icone={QrCode} titulo="Eventos e QR codes" descricao="Veja, imprima e compartilhe." />
          {ehAdmin(perfil) && (
            <Atalho para="/usuarios" icone={UserCog} titulo="Usuários" descricao="Crie acessos e defina os papéis." />
          )}

          <div className="cartao mt-1 flex flex-col gap-3 p-4">
            <p className="text-sm font-semibold text-tinta">Próximas etapas</p>
            <ul className="flex flex-col gap-2.5 text-[13px] text-tinta-600">
              <li className="flex items-center gap-3">
                <MapPinned className="size-4 text-marca-600" aria-hidden /> Pesquisa de rua
              </li>
              <li className="flex items-center gap-3">
                <Users className="size-4 text-marca-600" aria-hidden /> Lista de contatos e aprovação
              </li>
              <li className="flex items-center gap-3">
                <Database className="size-4 text-marca-600" aria-hidden /> Sincronização com o sistema atual
              </li>
            </ul>
          </div>
        </section>
      </div>
    </>
  )
}
