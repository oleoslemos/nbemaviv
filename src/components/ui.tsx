import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react'
import { iniciais } from '@/lib/formatos'
import type { Papel } from '@/types'

/* ---------- Aviso (erro, sucesso, atenção, informação) ---------- */
type TomAvisoInline = 'erro' | 'sucesso' | 'atencao' | 'info'

const ESTILO_AVISO: Record<TomAvisoInline, { classe: string; icone: LucideIcon }> = {
  erro: { classe: 'bg-red-50 text-red-800 ring-red-200', icone: CircleAlert },
  sucesso: { classe: 'bg-verde-50 text-verde-800 ring-verde-200', icone: CircleCheck },
  atencao: { classe: 'bg-amber-50 text-amber-900 ring-amber-200', icone: TriangleAlert },
  info: { classe: 'bg-marca-50 text-marca-800 ring-marca-200', icone: Info },
}

export function Aviso({ tom = 'info', children }: { tom?: TomAvisoInline; children: ReactNode }) {
  const { classe, icone: Icone } = ESTILO_AVISO[tom]
  return (
    <div
      role={tom === 'erro' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-lg p-3 text-[13px] leading-snug ring-1 ring-inset ${classe}`}
    >
      <Icone className="mt-0.5 size-[18px] shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  )
}

/* ---------- Esqueleto de carregamento ---------- */
export function Esqueleto({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-lg bg-tinta-200/60 ${className}`} />
}

export function ListaEsqueleto({ linhas = 3, altura = 'h-28' }: { linhas?: number; altura?: string }) {
  return (
    <div role="status" aria-label="Carregando" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: linhas }, (_, i) => (
        <Esqueleto key={i} className={`${altura} rounded-xl`} />
      ))}
    </div>
  )
}

/* ---------- Estado vazio ---------- */
export function EstadoVazio({
  icone: Icone,
  titulo,
  children,
  acao,
}: {
  icone: LucideIcon
  titulo: string
  children?: ReactNode
  acao?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-tinta-300 bg-white/60 px-6 py-10 text-center">
      <span className="grid size-11 place-items-center rounded-xl bg-marca-50 text-marca-700">
        <Icone className="size-5" aria-hidden />
      </span>
      <h2 className="text-base font-semibold text-tinta">{titulo}</h2>
      {children && <p className="max-w-sm text-sm text-tinta-600">{children}</p>}
      {acao}
    </div>
  )
}

/* ---------- Cabeçalho de página ---------- */
export function CabecalhoPagina({
  titulo,
  descricao,
  voltar,
  acoes,
  selo,
}: {
  titulo: string
  descricao?: ReactNode
  voltar?: { para: string; rotulo: string }
  acoes?: ReactNode
  selo?: ReactNode
}) {
  return (
    <header className="flex flex-col gap-3 print:hidden">
      {voltar && (
        <Link
          to={voltar.para}
          className="-ml-2 inline-flex min-h-9 w-fit items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-marca-700 hover:bg-marca-50"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {voltar.rotulo}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-tinta sm:text-2xl">{titulo}</h1>
            {selo}
          </div>
          {descricao && <p className="mt-0.5 text-sm text-tinta-600">{descricao}</p>}
        </div>
        {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
      </div>
    </header>
  )
}

/* ---------- Avatar com iniciais ---------- */
const COR_PAPEL: Record<Papel, string> = {
  administrador: 'bg-marca-600 text-white',
  distribuidor: 'bg-verde-700 text-white',
  representante: 'bg-tinta-600 text-white',
}

export function Avatar({ nome, papel, className = 'size-11' }: { nome: string; papel: Papel; className?: string }) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full text-xs font-semibold ${COR_PAPEL[papel]} ${className}`}
    >
      {iniciais(nome)}
    </span>
  )
}

/* ---------- Campo de formulário com rótulo ---------- */
export function Campo({
  rotulo,
  dica,
  children,
}: {
  rotulo: string
  dica?: ReactNode
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="rotulo">{rotulo}</span>
      {children}
      {dica && <span className="mt-1.5 block text-[13px] text-tinta-600 lg:mt-1 lg:text-xs">{dica}</span>}
    </label>
  )
}

/* ---------- Seção de formulário ---------- */
export function Secao({
  titulo,
  descricao,
  children,
}: {
  titulo: string
  descricao?: string
  children: ReactNode
}) {
  return (
    <fieldset className="cartao flex flex-col gap-5 p-4 sm:p-5 lg:gap-4">
      <legend className="sr-only">{titulo}</legend>
      <div aria-hidden>
        <h2 className="text-base font-semibold text-tinta lg:text-[15px]">{titulo}</h2>
        {descricao && <p className="mt-0.5 text-sm text-tinta-600 lg:text-[13px]">{descricao}</p>}
      </div>
      {children}
    </fieldset>
  )
}
