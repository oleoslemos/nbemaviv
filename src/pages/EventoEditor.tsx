import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Check, Loader2, Lock, QrCode, Save } from 'lucide-react'
import { Aviso, Campo, CabecalhoPagina, Esqueleto, Secao } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useEventos } from '@/hooks/useEventos'
import { useFeedback } from '@/hooks/useFeedback'
import {
  atualizarEvento,
  criarEvento,
  listarPesquisasAtivas,
  podeEditarEvento,
  urlPublica,
  type DadosEvento,
  type Evento,
  type Pesquisa,
} from '@/lib/eventos'
import { deInputLocal, paraInputLocal } from '@/lib/formatos'

type Props = {
  pesquisas: Pesquisa[]
  evento: Evento | null
}

/** Fim do dia, `dias` depois do início informado. */
function fimDoDia(inicioLocal: string, dias: number): string {
  const base = new Date(inicioLocal)
  const d = Number.isNaN(base.getTime()) ? new Date() : base
  d.setDate(d.getDate() + dias)
  d.setHours(23, 59, 0, 0)
  return paraInputLocal(d)
}

const ATALHOS_VALIDADE = [
  { rotulo: 'Só hoje', dias: 0 },
  { rotulo: '7 dias', dias: 7 },
  { rotulo: '30 dias', dias: 30 },
]

function Formulario({ pesquisas, evento }: Props) {
  const navigate = useNavigate()
  const { perfil } = useAuth()
  const { avisar } = useFeedback()

  const [nome, setNome] = useState(evento?.nome ?? '')
  const [local, setLocal] = useState(evento?.local ?? '')
  const [descricao, setDescricao] = useState(evento?.descricao ?? '')
  const [pesquisaId, setPesquisaId] = useState(evento?.pesquisa_id ?? pesquisas[0]?.id ?? '')
  const [validoDe, setValidoDe] = useState(() => paraInputLocal(evento?.valido_de ?? new Date()))
  const [validoAte, setValidoAte] = useState(() =>
    evento ? paraInputLocal(evento.valido_ate) : fimDoDia(paraInputLocal(new Date()), 7),
  )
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
      else {
        avisar('Alterações salvas.')
        navigate(`/eventos/${evento.id}`)
      }
    } else {
      const resposta = await criarEvento(dados, perfil!.id)
      if (resposta.dados === null) setErro(resposta.erro)
      else {
        avisar('Evento criado! O QR code já está pronto.')
        navigate(`/eventos/${resposta.dados.id}`)
      }
    }
    setEnviando(false)
  }

  return (
    <form onSubmit={enviar} className="flex max-w-2xl flex-col gap-4 lg:gap-5">
      <Secao titulo="Informações" descricao="Aparecem para quem abrir o QR code.">
        <Campo rotulo="Nome do evento">
          <input
            className="campo"
            placeholder="Ex.: Feira da Saúde 2027"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
            minLength={3}
            maxLength={100}
            autoComplete="off"
          />
        </Campo>
        <Campo rotulo="Local (opcional)">
          <input
            className="campo"
            placeholder="Ex.: Praça central, Coloninha"
            value={local}
            onChange={(e) => setLocal(e.target.value)}
            maxLength={150}
            autoComplete="off"
          />
        </Campo>
        <Campo rotulo="Descrição (opcional)">
          <textarea
            className="campo resize-y"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            rows={4}
            maxLength={500}
          />
        </Campo>
      </Secao>

      <Secao titulo="Pesquisa aplicada" descricao="Escolha quais perguntas as pessoas vão responder.">
        <div role="radiogroup" aria-label="Pesquisa aplicada" className="grid gap-3">
          {pesquisas.map((p) => {
            const selecionada = pesquisaId === p.id
            return (
              <label
                key={p.id}
                className={`flex items-start gap-3 rounded-xl p-4 transition focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-marca-500 ${
                  selecionada ? 'bg-marca-50 ring-2 ring-marca-500' : 'bg-white ring-1 ring-tinta-200 hover:ring-marca-300'
                } ${pesquisaTravada ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
              >
                <input
                  type="radio"
                  name="pesquisa"
                  className="sr-only"
                  checked={selecionada}
                  disabled={pesquisaTravada}
                  onChange={() => setPesquisaId(p.id)}
                />
                <span
                  aria-hidden
                  className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 ${
                    selecionada ? 'border-marca-600 bg-marca-600' : 'border-tinta-300 bg-white'
                  }`}
                >
                  {selecionada && <Check className="size-3 text-white" strokeWidth={4} />}
                </span>
                <span className="min-w-0">
                  <span className="block text-base font-semibold text-tinta lg:text-sm">{p.nome}</span>
                  {p.descricao && <span className="mt-1 block text-sm leading-snug text-tinta-600">{p.descricao}</span>}
                </span>
              </label>
            )
          })}
        </div>
        {pesquisaTravada && (
          <p className="flex items-center gap-2 text-sm text-tinta-600">
            <Lock className="size-4" aria-hidden /> Este evento já tem cadastros, então a pesquisa não pode mais ser trocada.
          </p>
        )}
      </Secao>

      <Secao titulo="Validade e limite" descricao="Fora deste período, o QR code não aceita cadastros.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Válido a partir de">
            <input
              className="campo"
              type="datetime-local"
              value={validoDe}
              onChange={(e) => setValidoDe(e.target.value)}
              required
            />
          </Campo>
          <Campo rotulo="Válido até">
            <input
              className="campo"
              type="datetime-local"
              value={validoAte}
              onChange={(e) => setValidoAte(e.target.value)}
              required
            />
          </Campo>
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Atalhos de validade">
          <span className="w-full text-sm text-tinta-600 sm:w-auto">Encerrar em:</span>
          {ATALHOS_VALIDADE.map((a) => (
            <button
              key={a.dias}
              type="button"
              onClick={() => setValidoAte(fimDoDia(validoDe, a.dias))}
              className="btn-secundario btn-pequeno flex-1 rounded-full sm:flex-none"
            >
              {a.rotulo}
            </button>
          ))}
        </div>
        <Campo rotulo="Limite de cadastros (opcional)" dica="Deixe em branco para não limitar.">
          <input
            className="campo sm:max-w-48"
            type="number"
            inputMode="numeric"
            min={1}
            placeholder="Sem limite"
            value={limite}
            onChange={(e) => setLimite(e.target.value)}
          />
        </Campo>
      </Secao>

      {evento && (
        <p className="flex items-start gap-2 rounded-xl bg-white/70 p-3 text-sm text-tinta-600">
          <QrCode className="mt-0.5 size-4 shrink-0 text-marca-600" aria-hidden />
          <span>
            Endereço do QR code: <span className="break-all font-medium text-tinta">{urlPublica(evento.slug)}</span>. Ele não
            muda, para o QR code já impresso continuar valendo.
          </span>
        </p>
      )}

      {erro && <Aviso tom="erro">{erro}</Aviso>}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
        <Link to={evento ? `/eventos/${evento.id}` : '/eventos'} className="btn-fantasma">
          Cancelar
        </Link>
        <button type="submit" disabled={enviando} className="btn-primario min-h-12 flex-1 text-base sm:flex-none sm:px-8">
          {enviando ? <Loader2 className="size-5 animate-spin" aria-hidden /> : evento ? <Save className="size-5" aria-hidden /> : <QrCode className="size-5" aria-hidden />}
          {enviando ? 'Salvando…' : evento ? 'Salvar alterações' : 'Criar evento e gerar QR code'}
        </button>
      </div>
    </form>
  )
}

// Atende /eventos/novo e /eventos/:id/editar.
export default function EventoEditor() {
  const { id } = useParams()
  const { perfil } = useAuth()
  const { eventos, erro: erroEventos } = useEventos()
  const [pesquisas, setPesquisas] = useState<Pesquisa[] | null>(null)
  const [erroPesquisas, setErroPesquisas] = useState<string | null>(null)

  useEffect(() => {
    void listarPesquisasAtivas().then((r) => (r.dados === null ? setErroPesquisas(r.erro) : setPesquisas(r.dados)))
  }, [])

  const titulo = id ? 'Editar evento' : 'Novo evento'
  const voltar = { para: id ? `/eventos/${id}` : '/eventos', rotulo: id ? 'Evento' : 'Eventos' }
  const erro = erroPesquisas ?? (id ? erroEventos : null)
  if (erro) {
    return (
      <>
        <CabecalhoPagina titulo={titulo} voltar={voltar} />
        <Aviso tom="erro">{erro}</Aviso>
      </>
    )
  }

  const carregando = !pesquisas || (id !== undefined && eventos === null)
  if (carregando) {
    return (
      <>
        <CabecalhoPagina titulo={titulo} voltar={voltar} />
        <div className="flex max-w-2xl flex-col gap-5">
          <Esqueleto className="h-64 rounded-xl" />
          <Esqueleto className="h-48 rounded-xl" />
        </div>
      </>
    )
  }

  const evento = id ? (eventos?.find((e) => e.id === id) ?? null) : null
  if (id && !evento) {
    return (
      <>
        <CabecalhoPagina titulo="Evento não encontrado" voltar={{ para: '/eventos', rotulo: 'Eventos' }} />
        <Aviso tom="atencao">Este evento não existe ou foi removido.</Aviso>
      </>
    )
  }
  if (evento && !podeEditarEvento(perfil, evento)) {
    return (
      <>
        <CabecalhoPagina titulo={evento.nome} voltar={voltar} />
        <Aviso tom="atencao">
          Você só pode editar os eventos que criou. Peça a um administrador ou a quem criou este evento
          {evento.criado_por_nome ? ` (${evento.criado_por_nome})` : ''}.
        </Aviso>
      </>
    )
  }
  if (pesquisas.length === 0) {
    return (
      <>
        <CabecalhoPagina titulo={titulo} voltar={voltar} />
        <Aviso tom="atencao">Não há nenhuma pesquisa ativa para aplicar no evento.</Aviso>
      </>
    )
  }

  return (
    <>
      <CabecalhoPagina
        titulo={titulo}
        voltar={voltar}
        descricao={
          id
            ? 'As mudanças valem na hora para quem abrir o QR code.'
            : 'Ao salvar, o QR code do evento é gerado automaticamente.'
        }
      />
      <Formulario key={id ?? 'novo'} pesquisas={pesquisas} evento={evento} />
    </>
  )
}
