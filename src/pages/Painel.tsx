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
    <div className="cartao flex flex-col gap-2 p-3.5 sm:p-5">
      <span className={`grid size-9 place-items-center rounded-xl sm:size-11 ${cor}`}>
        <Icone className="size-5" aria-hidden />
      </span>
      {valor === null ? (
        <Esqueleto className="h-8 w-12" />
      ) : (
        <p className="text-2xl font-extrabold leading-none tracking-tight text-tinta sm:text-4xl">{valor}</p>
      )}
      <p className="text-xs font-semibold text-tinta-600 sm:text-sm">{rotulo}</p>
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
      className="cartao group flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-elevado"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-marca-100 text-marca-700 transition group-hover:bg-marca-600 group-hover:text-white">
        <Icone className="size-6" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-tinta">{titulo}</span>
        <span className="block text-sm text-tinta-600">{descricao}</span>
      </span>
      <ChevronRight className="size-5 text-tinta-400 transition group-hover:translate-x-0.5 group-hover:text-marca-600" aria-hidden />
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
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-marca-600 via-marca-700 to-marca-900 p-6 text-white shadow-elevado sm:p-8">
        <div aria-hidden className="absolute -right-10 -top-14 size-52 rounded-full bg-verde-500/30 blur-2xl" />
        <div aria-hidden className="absolute -bottom-20 right-24 size-56 rounded-full bg-marca-300/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-marca-100">
              <Sparkles className="size-4 text-verde-300" aria-hidden /> {saudacao()}
            </p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Olá, {primeiroNome(perfil?.nome ?? '')}!
            </h1>
            <p className="mt-2 max-w-md text-marca-100">
              {eventos === null
                ? 'Carregando seus eventos…'
                : abertos.length > 0
                  ? `Você tem ${abertos.length} ${abertos.length === 1 ? 'evento aberto' : 'eventos abertos'} recebendo cadastros agora.`
                  : 'Nenhum evento aberto no momento.'}
            </p>
          </div>
          <Link to={podeCriar ? '/eventos/novo' : '/eventos'} className="btn-claro shrink-0 sm:min-h-12 sm:px-5">
            {podeCriar ? <Plus className="size-5" aria-hidden /> : <CalendarDays className="size-5" aria-hidden />}
            {podeCriar ? 'Novo evento' : 'Ver eventos'}
          </Link>
        </div>
      </section>

      {erro && <Aviso tom="erro">{erro}</Aviso>}

      <section aria-label="Resumo" className="grid grid-cols-3 gap-3 sm:gap-4">
        <Indicador icone={CalendarCheck} valor={eventos ? abertos.length : null} rotulo="Abertos agora" cor="bg-verde-100 text-verde-700" />
        <Indicador icone={Users} valor={eventos ? totalCadastros : null} rotulo="Cadastros" cor="bg-marca-100 text-marca-700" />
        <Indicador icone={CalendarDays} valor={eventos ? eventos.length : null} rotulo="Eventos no total" cor="bg-tinta-100 text-tinta-700" />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section aria-labelledby="titulo-abertos" className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 id="titulo-abertos" className="text-lg font-bold">
              Eventos abertos
            </h2>
            <Link to="/eventos" className="text-sm font-semibold text-marca-700 hover:underline">
              Ver todos
            </Link>
          </div>

          {eventos === null && !erro && (
            <div className="flex flex-col gap-3">
              <Esqueleto className="h-20 rounded-2xl" />
              <Esqueleto className="h-20 rounded-2xl" />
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
                  className="cartao group flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-elevado"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-verde-100 text-verde-700">
                    <QrCode className="size-6" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{e.nome}</span>
                    <span className="block truncate text-sm text-tinta-600">{formatarPeriodo(e.valido_de, e.valido_ate)}</span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <StatusEvento situacao={e.situacao} />
                    <span className="text-xs font-semibold text-tinta-600">
                      {e.total_cadastros} {e.total_cadastros === 1 ? 'cadastro' : 'cadastros'}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="titulo-atalhos" className="flex flex-col gap-3">
          <h2 id="titulo-atalhos" className="text-lg font-bold">
            Atalhos
          </h2>
          <Atalho para="/eventos" icone={QrCode} titulo="Eventos e QR codes" descricao="Veja, imprima e compartilhe." />
          {ehAdmin(perfil) && (
            <Atalho para="/usuarios" icone={UserCog} titulo="Usuários" descricao="Crie acessos e defina os papéis." />
          )}

          <div className="cartao mt-1 flex flex-col gap-3 p-5">
            <p className="text-sm font-bold text-tinta">Próximas etapas</p>
            <ul className="flex flex-col gap-2.5 text-sm text-tinta-600">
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
