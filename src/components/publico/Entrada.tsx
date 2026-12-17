import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'
import { CircleAlert } from 'lucide-react'

type Base = {
  id: string
  rotulo: string
  opcional?: boolean
  dica?: ReactNode
  erro?: string
  /** Elemento posicionado dentro do campo (ex.: indicador de busca) */
  extra?: ReactNode
}

function Moldura({ id, rotulo, opcional, dica, erro, extra, children }: Base & { children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="rotulo">
        {rotulo}
        {opcional && <span className="ml-1 font-normal text-tinta-500">(opcional)</span>}
      </label>
      <div className="relative">
        {children}
        {extra}
      </div>
      {dica && !erro && (
        <p id={`${id}-dica`} className="mt-1.5 text-xs text-tinta-600">
          {dica}
        </p>
      )}
      {erro && (
        <p id={`${id}-erro`} role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-700">
          <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
          {erro}
        </p>
      )}
    </div>
  )
}

const classeCampo = (erro?: string) =>
  `campo ${erro ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15' : ''}`

const descricao = (id: string, erro?: string, dica?: ReactNode) =>
  erro ? `${id}-erro` : dica ? `${id}-dica` : undefined

export const Entrada = forwardRef<HTMLInputElement, Base & InputHTMLAttributes<HTMLInputElement>>(function Entrada(
  { id, rotulo, opcional, dica, erro, extra, className = '', ...props },
  ref,
) {
  return (
    <Moldura id={id} rotulo={rotulo} opcional={opcional} dica={dica} erro={erro} extra={extra}>
      <input
        ref={ref}
        id={id}
        data-erro={erro ? 'true' : undefined}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao(id, erro, dica)}
        className={`${classeCampo(erro)} ${className}`}
        {...props}
      />
    </Moldura>
  )
})

export function Selecao({
  id,
  rotulo,
  opcional,
  dica,
  erro,
  extra,
  className = '',
  children,
  ...props
}: Base & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Moldura id={id} rotulo={rotulo} opcional={opcional} dica={dica} erro={erro} extra={extra}>
      <select
        id={id}
        data-erro={erro ? 'true' : undefined}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao(id, erro, dica)}
        className={`${classeCampo(erro)} ${className}`}
        {...props}
      >
        {children}
      </select>
    </Moldura>
  )
}
