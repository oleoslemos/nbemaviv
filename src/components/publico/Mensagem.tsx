import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

/** Cartão de aviso para quando não há formulário a mostrar (evento fechado, erro, sucesso). */
export default function Mensagem({
  icone: Icone,
  tom = 'neutro',
  titulo,
  children,
  acao,
}: {
  icone: LucideIcon
  tom?: 'neutro' | 'sucesso'
  titulo: string
  children?: ReactNode
  acao?: ReactNode
}) {
  return (
    <section role="status" className="cartao animate-surgir flex flex-col items-center gap-3 p-8 text-center">
      <span
        className={`grid size-16 place-items-center rounded-full ${
          tom === 'sucesso' ? 'bg-verde-100 text-verde-700' : 'bg-tinta-100 text-tinta-500'
        }`}
      >
        <Icone className="size-8" aria-hidden />
      </span>
      <h1 id="titulo-passo" tabIndex={-1} className="text-2xl font-extrabold tracking-tight text-tinta outline-none">
        {titulo}
      </h1>
      {children && <div className="max-w-sm text-sm leading-relaxed text-tinta-600">{children}</div>}
      {acao}
    </section>
  )
}
