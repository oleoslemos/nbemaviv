import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import {
  atualizarEvento,
  criarEvento,
  listarEventos,
  listarPesquisasAtivas,
  urlPublica,
  type DadosEvento,
  type Evento,
  type Pesquisa,
} from '@/lib/eventos'
import { deInputLocal, paraInputLocal } from '@/lib/formatos'

const campo = 'w-full rounded border border-slate-300 bg-white px-3 py-2 outline-none focus:border-teal-600'

type Props = {
  pesquisas: Pesquisa[]
  evento: Evento | null
}

function Formulario({ pesquisas, evento }: Props) {
  const navigate = useNavigate()
  const { perfil } = useAuth()

  const [nome, setNome] = useState(evento?.nome ?? '')
  const [local, setLocal] = useState(evento?.local ?? '')
  const [descricao, setDescricao] = useState(evento?.descricao ?? '')
  const [pesquisaId, setPesquisaId] = useState(evento?.pesquisa_id ?? pesquisas[0]?.id ?? '')
  const [validoDe, setValidoDe] = useState(() => paraInputLocal(evento?.valido_de ?? new Date()))
  const [validoAte, setValidoAte] = useState(() => {
    if (evento) return paraInputLocal(evento.valido_ate)
    const fim = new Date()
    fim.setDate(fim.getDate() + 7)
    fim.setHours(23, 59, 0, 0)
    return paraInputLocal(fim)
  })
  const [limite, setLimite] = useState(evento?.limite_cadastros ? String(evento.limite_cadastros) : '')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  // Com cadastros já feitos, trocar a pesquisa deixaria as respostas inconsistentes.
  const pesquisaTravada = Boolean(evento && evento.total_cadastros > 0)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro(null)

    if (!pesquisaId) {
      setErro('Escolha a pesquisa do evento.')
      return
    }
    if (new Date(validoAte) <= new Date(validoDe)) {
      setErro('O fim da validade precisa ser depois do início.')
      return
    }
    const limiteNumero = limite.trim() === '' ? null : Number.parseInt(limite, 10)
    if (limiteNumero !== null && (!Number.isInteger(limiteNumero) || limiteNumero < 1)) {
      setErro('O limite de cadastros precisa ser um número maior que zero, ou ficar em branco.')
      return
    }

    const dados: DadosEvento = {
      nome,
      local,
      descricao,
      pesquisa_id: pesquisaId,
      valido_de: deInputLocal(validoDe),
      valido_ate: deInputLocal(validoAte),
      limite_cadastros: limiteNumero,
    }

    setEnviando(true)
    if (evento) {
      const resposta = await atualizarEvento(evento.id, dados, !pesquisaTravada)
      if (resposta.erro) setErro(resposta.erro)
      else navigate(`/eventos/${evento.id}`)
    } else {
      const resposta = await criarEvento(dados, perfil!.id)
      if (resposta.dados === null) setErro(resposta.erro)
      else navigate(`/eventos/${resposta.dados.id}`)
    }
    setEnviando(false)
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-3">
      <input
        className={campo}
        placeholder="Nome do evento"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        required
        minLength={3}
        maxLength={100}
        autoComplete="off"
      />
      <input
        className={campo}
        placeholder="Local (opcional)"
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        maxLength={150}
        autoComplete="off"
      />
      <textarea
        className={campo}
        placeholder="Descrição (opcional, aparece para quem abrir o QR code)"
        value={descricao}
        onChange={(e) => setDescricao(e.target.value)}
        rows={3}
        maxLength={500}
      />

      <label className="flex flex-col gap-1 text-sm">
        Pesquisa aplicada
        <select
          className={campo}
          value={pesquisaId}
          disabled={pesquisaTravada}
          onChange={(e) => setPesquisaId(e.target.value)}
          required
        >
          {pesquisas.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </select>
        {pesquisaTravada && (
          <span className="text-xs text-slate-500">
            Este evento já tem cadastros, então a pesquisa não pode mais ser trocada.
          </span>
        )}
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          Válido a partir de
          <input
            className={campo}
            type="datetime-local"
            value={validoDe}
            onChange={(e) => setValidoDe(e.target.value)}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Válido até
          <input
            className={campo}
            type="datetime-local"
            value={validoAte}
            onChange={(e) => setValidoAte(e.target.value)}
            required
          />
        </label>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        Limite de cadastros (opcional)
        <input
          className={campo}
          type="number"
          inputMode="numeric"
          min={1}
          placeholder="Sem limite"
          value={limite}
          onChange={(e) => setLimite(e.target.value)}
        />
      </label>

      {evento && (
        <p className="text-xs text-slate-500">
          Endereço do QR code: <span className="break-all">{urlPublica(evento.slug)}</span>. Ele não muda, para o
          QR code já impresso continuar valendo.
        </p>
      )}

      {erro && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>}

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={enviando}
          className="rounded bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {enviando ? 'Salvando…' : evento ? 'Salvar alterações' : 'Criar evento e gerar QR code'}
        </button>
        <Link to={evento ? `/eventos/${evento.id}` : '/eventos'} className="text-sm text-slate-600 underline">
          Cancelar
        </Link>
      </div>
    </form>
  )
}

// Atende /eventos/novo e /eventos/:id/editar.
export default function EventoEditor() {
  const { id } = useParams()
  const [pesquisas, setPesquisas] = useState<Pesquisa[] | null>(null)
  // undefined = carregando; null = não encontrado (ou novo evento)
  const [evento, setEvento] = useState<Evento | null | undefined>(id ? undefined : null)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    void listarPesquisasAtivas().then((r) => (r.dados === null ? setErro(r.erro) : setPesquisas(r.dados)))
    if (id) {
      void listarEventos().then((r) => {
        if (r.dados === null) setErro(r.erro)
        else setEvento(r.dados.find((e) => e.id === id) ?? null)
      })
    }
  }, [id])

  if (erro) return <p className="rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>
  if (!pesquisas || evento === undefined) return <p className="text-slate-500">Carregando…</p>
  if (id && evento === null) {
    return (
      <p>
        Evento não encontrado.{' '}
        <Link to="/eventos" className="text-teal-800 underline">
          Voltar para a lista
        </Link>
      </p>
    )
  }
  if (pesquisas.length === 0) {
    return <p className="rounded bg-amber-50 p-3 text-amber-800">Não há nenhuma pesquisa ativa para aplicar no evento.</p>
  }

  return (
    <section className="flex max-w-lg flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold">{id ? 'Editar evento' : 'Novo evento'}</h1>
        <p className="text-sm text-slate-600">
          {id
            ? 'As mudanças valem na hora para quem abrir o QR code.'
            : 'Ao salvar, o QR code do evento é gerado automaticamente.'}
        </p>
      </div>
      <Formulario key={id ?? 'novo'} pesquisas={pesquisas} evento={evento ?? null} />
    </section>
  )
}
