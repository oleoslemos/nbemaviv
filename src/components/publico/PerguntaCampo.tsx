import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { CircleAlert } from 'lucide-react'
import { dataEmBrasilia, obterHorariosDisponiveis, obterRegrasAgenda } from '@/lib/cadastroPublico'
import type { Pergunta, ValorResposta } from '@/lib/cadastroPublico'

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
  compacto,
}: {
  tipo: 'radio' | 'checkbox'
  nome: string
  rotulo: string
  marcado: boolean
  aoMudar: () => void
  compacto?: boolean
}) {
  return (
    <label className="relative block cursor-pointer">
      <input type={tipo} name={nome} checked={marcado} onChange={aoMudar} className="peer sr-only" />
      <span className={`flex min-h-11 items-center rounded-xl border border-tinta-200 bg-white py-2 ${compacto ? 'gap-2 px-2.5' : 'gap-2.5 px-3'} text-[13px] leading-snug text-tinta transition hover:border-marca-300 peer-checked:border-marca-600 peer-checked:bg-marca-50 peer-checked:font-semibold peer-focus-visible:ring-4 peer-focus-visible:ring-marca-500/25`}>
        <span
          aria-hidden
          className={`grid size-[18px] shrink-0 place-items-center border-2 transition ${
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

/**
 * Agendamento: a pessoa escolhe o dia (até 30 dias à frente) e, em seguida, um dos horários livres.
 * Os horários vêm do banco (a partir das 08h, com 3h de intervalo entre agendamentos).
 * A resposta só vale com dia e horário escolhidos (formato AAAA-MM-DDTHH:mm).
 */
function DataHora({ id, titulo, valor, erro, aoMudar }: { id: string; titulo: React.ReactNode; valor: ValorResposta | undefined; erro?: string; aoMudar: Props['aoMudar'] }) {
  const { slug = '' } = useParams()
  const inicial = typeof valor === 'string' ? valor.split('T') : []
  const [data, setData] = useState(inicial[0] ?? '')
  const [hora, setHora] = useState(inicial[1] ?? '')
  const [diasMax, setDiasMax] = useState(30)
  const [horarios, setHorarios] = useState<string[] | null | undefined>(undefined) // undefined = carregando

  useEffect(() => {
    let ativo = true
    void obterRegrasAgenda().then((r) => ativo && setDiasMax(r.dias_max))
    return () => {
      ativo = false
    }
  }, [])

  useEffect(() => {
    if (!data) return
    let ativo = true
    void obterHorariosDisponiveis(slug, data).then((lista) => {
      if (!ativo) return
      setHorarios(lista)
      // O horário escolhido antes pode ter sido ocupado por outra pessoa.
      if (lista && hora && !lista.includes(hora)) {
        setHora('')
        aoMudar(undefined)
      }
    })
    return () => {
      ativo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, slug])

  function escolherDia(novaData: string) {
    setData(novaData)
    setHora('')
    setHorarios(novaData ? undefined : null)
    aoMudar(undefined)
  }

  function escolherHora(h: string) {
    setHora(h)
    aoMudar(`${data}T${h}`)
  }

  const semHorarios = data !== '' && horarios !== undefined && horarios !== null && horarios.length === 0
  const mensagem = erro
  return (
    <fieldset data-erro={erro ? 'true' : undefined} tabIndex={-1} className="outline-none">
      <legend className="rotulo">{titulo}</legend>
      <input
        id={id}
        type="date"
        aria-label="Dia"
        min={dataEmBrasilia(0)}
        max={dataEmBrasilia(diasMax)}
        className={`campo ${mensagem ? 'border-red-500' : ''}`}
        value={data}
        onChange={(e) => escolherDia(e.target.value)}
        aria-invalid={mensagem ? true : undefined}
      />
      <p className="mt-1.5 text-[13px] text-tinta-600">Agendamentos até {diasMax} dias à frente.</p>

      {data && horarios === undefined && <p className="mt-3 text-sm text-tinta-600">Buscando horários livres…</p>}
      {data && horarios === null && (
        <p role="alert" className="mt-3 text-sm font-medium text-red-700">
          Não foi possível buscar os horários. Confira sua conexão e escolha o dia de novo.
        </p>
      )}
      {semHorarios && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
          Não há horários livres neste dia. Escolha outro dia.
        </p>
      )}
      {horarios && horarios.length > 0 && (
        <div className="mt-3">
          <p className="mb-2 text-sm font-medium text-tinta-700">Horários livres</p>
          <div role="radiogroup" aria-label="Horários livres" className="grid grid-cols-4 gap-2">
            {horarios.map((h) => (
              <label key={h} className="relative block cursor-pointer">
                <input type="radio" name={id} checked={hora === h} onChange={() => escolherHora(h)} className="peer sr-only" />
                <span className="grid min-h-11 place-items-center rounded-xl border border-tinta-200 bg-white text-[15px] text-tinta transition hover:border-marca-300 peer-checked:border-marca-600 peer-checked:bg-marca-600 peer-checked:font-semibold peer-checked:text-white peer-focus-visible:ring-4 peer-focus-visible:ring-marca-500/25">
                  {h}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}
      <Erro id={`${id}-erro`} texto={mensagem} />
    </fieldset>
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

  if (p.tipo === 'data_hora') return <DataHora id={id} titulo={titulo} valor={valor} erro={erro} aoMudar={aoMudar} />

  if (p.tipo === 'texto') {
    const comum = {
      id,
      'data-erro': erro ? 'true' : undefined,
      'aria-invalid': erro ? true : undefined,
      'aria-describedby': erro ? `${id}-erro` : undefined,
      className: `campo uppercase ${erro ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15' : ''}`,
    }
    return (
      <div>
        <label htmlFor={id} className="rotulo">
          {titulo}
        </label>
        <textarea
          {...comum}
          rows={2}
          maxLength={300}
          value={typeof valor === 'string' ? valor : ''}
          onChange={(e) => aoMudar(e.target.value.toLocaleUpperCase('pt-BR'))}
        />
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
  // Poucas opções curtas (ex.: Manhã / Tarde / Noite) ficam todas na mesma linha.
  const emLinha = unica && p.opcoes.length <= 3 && p.opcoes.every((o) => o.length <= 12)
  return (
    <fieldset data-erro={erro ? 'true' : undefined} tabIndex={-1} className="outline-none">
      <legend className="rotulo">{titulo}</legend>
      {!unica && <p className="-mt-1 mb-2 text-xs text-tinta-500">Pode marcar mais de uma.</p>}
      <div role={unica ? 'radiogroup' : 'group'} className={`grid gap-2 ${emLinha ? 'grid-cols-3' : 'sm:grid-cols-2'}`}>
        {p.opcoes.map((opcao) => (
          <Opcao
            key={opcao}
            tipo={unica ? 'radio' : 'checkbox'}
            nome={id}
            rotulo={opcao}
            compacto={emLinha}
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
