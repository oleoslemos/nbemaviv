import { CircleAlert } from 'lucide-react'
import type { Pergunta, ValorResposta } from '@/lib/cadastroPublico'
import { paraInputLocal } from '@/lib/formatos'

type Props = {
  pergunta: Pergunta
  valor: ValorResposta | undefined
  erro?: string
  aoMudar: (valor: ValorResposta | undefined) => void
}

/** Opção de marcar (uma só ou várias): cartão grande, fácil de tocar. */
function Opcao({
  tipo,
  nome,
  rotulo,
  marcado,
  aoMudar,
}: {
  tipo: 'radio' | 'checkbox'
  nome: string
  rotulo: string
  marcado: boolean
  aoMudar: () => void
}) {
  return (
    <label className="relative block cursor-pointer">
      <input type={tipo} name={nome} checked={marcado} onChange={aoMudar} className="peer sr-only" />
      <span className="flex min-h-12 items-center gap-3 rounded-xl border border-tinta-200 bg-white px-3.5 py-2.5 text-[15px] text-tinta transition hover:border-marca-300 peer-checked:border-marca-600 peer-checked:bg-marca-50 peer-checked:font-semibold peer-focus-visible:ring-4 peer-focus-visible:ring-marca-500/25">
        <span
          aria-hidden
          className={`grid size-5 shrink-0 place-items-center border-2 transition ${
            tipo === 'radio' ? 'rounded-full' : 'rounded-md'
          } ${marcado ? 'border-marca-600 bg-marca-600' : 'border-tinta-300 bg-white'}`}
        >
          {marcado &&
            (tipo === 'radio' ? (
              <span className="size-2 rounded-full bg-white" />
            ) : (
              <svg viewBox="0 0 12 12" className="size-3 text-white" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M2.5 6.2 5 8.7l4.5-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ))}
        </span>
        {rotulo}
      </span>
    </label>
  )
}

function Erro({ id, texto }: { id: string; texto?: string }) {
  if (!texto) return null
  return (
    <p id={id} role="alert" className="mt-2 flex items-start gap-1.5 text-xs font-medium text-red-700">
      <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
      {texto}
    </p>
  )
}

export default function PerguntaCampo({ pergunta: p, valor, erro, aoMudar }: Props) {
  const id = `pergunta-${p.id}`
  const titulo = (
    <>
      {p.texto}
      {p.obrigatoria && (
        <span className="ml-1 text-red-600" title="Obrigatória">
          *
        </span>
      )}
    </>
  )

  if (p.tipo === 'texto' || p.tipo === 'data_hora') {
    const comum = {
      id,
      'data-erro': erro ? 'true' : undefined,
      'aria-invalid': erro ? true : undefined,
      'aria-describedby': erro ? `${id}-erro` : undefined,
      className: `campo ${erro ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15' : ''}`,
    }
    return (
      <div>
        <label htmlFor={id} className="rotulo">
          {titulo}
        </label>
        {p.tipo === 'texto' ? (
          <textarea
            {...comum}
            rows={2}
            maxLength={300}
            value={typeof valor === 'string' ? valor : ''}
            onChange={(e) => aoMudar(e.target.value)}
          />
        ) : (
          <input
            {...comum}
            type="datetime-local"
            min={paraInputLocal(new Date())}
            value={typeof valor === 'string' ? valor : ''}
            onChange={(e) => aoMudar(e.target.value)}
          />
        )}
        <Erro id={`${id}-erro`} texto={erro} />
      </div>
    )
  }

  if (p.tipo === 'nota') {
    return (
      <fieldset data-erro={erro ? 'true' : undefined} tabIndex={-1} className="outline-none">
        <legend className="rotulo">{titulo}</legend>
        <div role="radiogroup" className="grid grid-cols-6 gap-2 sm:grid-cols-11">
          {Array.from({ length: 11 }, (_, n) => (
            <label key={n} className="relative block cursor-pointer">
              <input
                type="radio"
                name={id}
                checked={valor === n}
                onChange={() => aoMudar(n)}
                className="peer sr-only"
              />
              <span className="grid h-12 place-items-center rounded-xl border border-tinta-200 bg-white text-base font-bold text-tinta transition hover:border-marca-300 peer-checked:border-marca-600 peer-checked:bg-marca-600 peer-checked:text-white peer-focus-visible:ring-4 peer-focus-visible:ring-marca-500/25">
                {n}
              </span>
            </label>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-tinta-500">
          <span>0 = pior nota</span>
          <span>10 = melhor nota</span>
        </div>
        <Erro id={`${id}-erro`} texto={erro} />
      </fieldset>
    )
  }

  const unica = p.tipo === 'unica'
  const marcadas = Array.isArray(valor) ? valor : []
  return (
    <fieldset data-erro={erro ? 'true' : undefined} tabIndex={-1} className="outline-none">
      <legend className="rotulo">{titulo}</legend>
      {!unica && <p className="-mt-1 mb-2 text-xs text-tinta-500">Pode marcar mais de uma.</p>}
      <div role={unica ? 'radiogroup' : 'group'} className="grid gap-2 sm:grid-cols-2">
        {p.opcoes.map((opcao) => (
          <Opcao
            key={opcao}
            tipo={unica ? 'radio' : 'checkbox'}
            nome={id}
            rotulo={opcao}
            marcado={unica ? valor === opcao : marcadas.includes(opcao)}
            aoMudar={() => {
              if (unica) aoMudar(opcao)
              else {
                const novas = marcadas.includes(opcao) ? marcadas.filter((o) => o !== opcao) : [...marcadas, opcao]
                aoMudar(novas.length > 0 ? novas : undefined)
              }
            }}
          />
        ))}
      </div>
      <Erro id={`${id}-erro`} texto={erro} />
    </fieldset>
  )
}
