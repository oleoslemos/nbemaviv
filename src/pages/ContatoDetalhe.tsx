import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  BellRing,
  CalendarClock,
  ClipboardList,
  History,
  MessageCircle,
  Phone,
  Trash2,
  UserRound,
} from 'lucide-react'
import SeloStatus from '@/components/StatusContato'
import { Aviso, CabecalhoPagina, Campo, EstadoVazio, Esqueleto, Secao } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useFeedback } from '@/hooks/useFeedback'
import { dataEmBrasilia } from '@/lib/cadastroPublico'
import {
  agendarContato,
  ETAPAS_ESCOLHA,
  excluirContato,
  horariosDoContato,
  linkWhatsapp,
  MODELOS_MENSAGEM,
  obterContato,
  podeExcluirContato,
  registrarAcompanhamento,
  STATUS,
  TIPO_CONTATO,
  type DetalheCompleto,
  type StatusContato,
  type TipoContato,
} from '@/lib/contatos'
import { formatarDataHora, mascararCep, mascararCpf, mascararWhatsapp, primeiroNome } from '@/lib/formatos'

const TIPOS: TipoContato[] = ['whatsapp', 'ligacao', 'visita', 'apresentacao', 'outro']

/** Data de hoje (AAAA-MM-DD, horário de Brasília) mais N dias. */
const emDias = (n: number) => dataEmBrasilia(n)

function Dado({ rotulo, valor }: { rotulo: string; valor: string | null | undefined }) {
  if (!valor) return null
  return (
    <div>
      <dt className="text-xs text-tinta-500">{rotulo}</dt>
      <dd className="text-sm text-tinta">{valor}</dd>
    </div>
  )
}

function textoResposta(v: unknown): string {
  if (Array.isArray(v)) return v.join(', ')
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v)) return formatarDataHora(v)
  return String(v ?? '')
}

/* ------------------------------ Registrar contato ------------------------------ */

function FormRegistro({ contatoId, status, aoSalvar }: { contatoId: string; status: StatusContato; aoSalvar: () => void }) {
  const { avisar } = useFeedback()
  const [tipo, setTipo] = useState<TipoContato>('whatsapp')
  const [anotacao, setAnotacao] = useState('')
  const [etapa, setEtapa] = useState<StatusContato | ''>('')
  const [dataRetorno, setDataRetorno] = useState('')
  const [horaRetorno, setHoraRetorno] = useState('09:00')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    if (!anotacao.trim() && !etapa) {
      setErro('Escreva o que foi conversado ou escolha a nova etapa.')
      return
    }
    setSalvando(true)
    const r = await registrarAcompanhamento(contatoId, {
      tipo,
      anotacao,
      novoStatus: etapa || null,
      proximoContato: dataRetorno ? new Date(`${dataRetorno}T${horaRetorno || '09:00'}`).toISOString() : null,
    })
    setSalvando(false)
    if (r.erro) return setErro(r.erro)
    avisar('Contato registrado.')
    setAnotacao('')
    setEtapa('')
    setDataRetorno('')
    aoSalvar()
  }

  return (
    <form onSubmit={salvar} noValidate>
      <Secao titulo="Registrar contato" descricao="Anote o que aconteceu e quando falar de novo com a pessoa.">
        <fieldset>
          <legend className="rotulo">Como foi o contato?</legend>
          <div className="flex flex-wrap gap-2">
            {TIPOS.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={tipo === t}
                onClick={() => setTipo(t)}
                className={`btn-pequeno rounded-full px-3.5 ${tipo === t ? 'btn-primario' : 'btn-secundario'}`}
              >
                {TIPO_CONTATO[t]}
              </button>
            ))}
          </div>
        </fieldset>

        <Campo rotulo="O que foi conversado (opcional)">
          <textarea className="campo resize-y" rows={3} maxLength={1000} value={anotacao} onChange={(e) => setAnotacao(e.target.value)} />
        </Campo>

        <Campo rotulo="Etapa" dica="Deixe em “manter” se a etapa continua a mesma.">
          <select className="campo" value={etapa} onChange={(e) => setEtapa(e.target.value as StatusContato | '')}>
            <option value="">Manter ({STATUS[status].rotulo})</option>
            {ETAPAS_ESCOLHA.filter((s) => s !== status).map((s) => (
              <option key={s} value={s}>
                {STATUS[s].rotulo}
              </option>
            ))}
          </select>
        </Campo>

        <fieldset>
          <legend className="rotulo">
            Próximo contato <span className="font-normal text-tinta-500">(opcional)</span>
          </legend>
          <div className="mb-2 flex flex-wrap gap-2">
            {[
              ['Amanhã', 1],
              ['Em 3 dias', 3],
              ['Em 1 semana', 7],
              ['Em 1 mês', 30],
            ].map(([rotulo, dias]) => (
              <button key={rotulo} type="button" className="btn-secundario btn-pequeno rounded-full" onClick={() => setDataRetorno(emDias(dias as number))}>
                {rotulo}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_8.75rem] gap-2">
            <input type="date" aria-label="Dia do próximo contato" className="campo min-w-0" min={emDias(0)} value={dataRetorno} onChange={(e) => setDataRetorno(e.target.value)} />
            <input type="time" aria-label="Hora do próximo contato" className="campo min-w-0" value={horaRetorno} onChange={(e) => setHoraRetorno(e.target.value)} />
          </div>
        </fieldset>

        {erro && <Aviso tom="erro">{erro}</Aviso>}
        <button type="submit" className="btn-primario w-full sm:w-fit" disabled={salvando}>
          {salvando ? 'Salvando…' : 'Salvar contato'}
        </button>
      </Secao>
    </form>
  )
}

/* ---------------------------------- Agendamento ---------------------------------- */

function Agendamento({ contatoId, agendado, aoMudar }: { contatoId: string; agendado: string | null; aoMudar: () => void }) {
  const { avisar, confirmar } = useFeedback()
  const [aberto, setAberto] = useState(false)
  const [data, setData] = useState('')
  const [horarios, setHorarios] = useState<string[] | null | undefined>(undefined)
  const [hora, setHora] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!data) return
    let ativo = true
    void horariosDoContato(contatoId, data).then((l) => ativo && setHorarios(l))
    return () => {
      ativo = false
    }
  }, [contatoId, data])

  async function confirmarHorario() {
    setSalvando(true)
    setErro(null)
    const r = await agendarContato(contatoId, new Date(`${data}T${hora}:00-03:00`).toISOString())
    setSalvando(false)
    if (r.erro) return setErro(r.erro)
    avisar('Agendamento salvo.')
    setAberto(false)
    setData('')
    setHora('')
    aoMudar()
  }

  async function cancelar() {
    const ok = await confirmar({ titulo: 'Cancelar o agendamento?', mensagem: 'O horário volta a ficar livre para outras pessoas.', confirmar: 'Cancelar agendamento', perigo: true })
    if (!ok) return
    const r = await agendarContato(contatoId, null)
    if (r.erro) return avisar(r.erro, 'erro')
    avisar('Agendamento cancelado.')
    aoMudar()
  }

  return (
    <Secao titulo="Agendamento" descricao="Horários a partir das 08h, com 3h de intervalo entre agendamentos, até 30 dias à frente.">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm text-tinta">
          <CalendarClock className="size-4 text-sky-700" aria-hidden />
          {agendado ? <strong className="font-semibold">{formatarDataHora(agendado)}</strong> : <span className="text-tinta-600">Sem horário marcado.</span>}
        </p>
        <div className="flex gap-2">
          <button type="button" className="btn-secundario btn-pequeno" onClick={() => setAberto((v) => !v)}>
            {agendado ? 'Remarcar' : 'Agendar'}
          </button>
          {agendado && (
            <button type="button" className="btn-fantasma btn-pequeno text-red-700 hover:bg-red-50" onClick={() => void cancelar()}>
              Cancelar
            </button>
          )}
        </div>
      </div>

      {aberto && (
        <div className="flex flex-col gap-3 rounded-xl bg-tinta-50 p-3.5">
          <Campo rotulo="Dia">
            <input
              type="date"
              className="campo"
              min={emDias(0)}
              max={emDias(30)}
              value={data}
              onChange={(e) => {
                setData(e.target.value)
                setHora('')
                setHorarios(undefined)
              }}
            />
          </Campo>
          {data && horarios === undefined && <p className="text-sm text-tinta-600">Buscando horários livres…</p>}
          {horarios === null && <p className="text-sm font-medium text-red-700">Não foi possível buscar os horários.</p>}
          {horarios && horarios.length === 0 && <p className="text-sm text-amber-900">Sem horários livres neste dia. Escolha outro dia.</p>}
          {horarios && horarios.length > 0 && (
            <div role="radiogroup" aria-label="Horários livres" className="grid grid-cols-4 gap-2">
              {horarios.map((h) => (
                <label key={h} className="relative block cursor-pointer">
                  <input type="radio" name="horario-agenda" className="peer sr-only" checked={hora === h} onChange={() => setHora(h)} />
                  <span className="grid min-h-11 place-items-center rounded-xl border border-tinta-200 bg-white text-[15px] transition peer-checked:border-marca-600 peer-checked:bg-marca-600 peer-checked:font-semibold peer-checked:text-white peer-focus-visible:ring-4 peer-focus-visible:ring-marca-500/25">
                    {h}
                  </span>
                </label>
              ))}
            </div>
          )}
          {erro && <Aviso tom="erro">{erro}</Aviso>}
          <button type="button" className="btn-primario w-full sm:w-fit" disabled={!hora || salvando} onClick={() => void confirmarHorario()}>
            {salvando ? 'Salvando…' : 'Confirmar horário'}
          </button>
        </div>
      )}
    </Secao>
  )
}

/* -------------------------------------- Página -------------------------------------- */

export default function ContatoDetalhe() {
  const { id = '' } = useParams()
  const navegar = useNavigate()
  const { perfil } = useAuth()
  const { avisar, confirmar } = useFeedback()
  const [excluindo, setExcluindo] = useState(false)
  const [erroExcluir, setErroExcluir] = useState<string | null>(null)
  const [detalhe, setDetalhe] = useState<DetalheCompleto | null | undefined>(undefined)
  const [erro, setErro] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    const r = await obterContato(id)
    if (r.dados === null && r.erro) setErro(r.erro)
    else {
      setErro(null)
      setDetalhe(r.dados)
    }
  }, [id])

  useEffect(() => {
    void carregar()
  }, [carregar])

  if (erro) return <Aviso tom="erro">{erro}</Aviso>
  if (detalhe === undefined) return <Esqueleto className="h-64 rounded-xl" />
  if (detalhe === null) {
    return (
      <>
        <CabecalhoPagina titulo="Pré-cadastro não encontrado" voltar={{ para: '/contatos', rotulo: 'Pré-venda' }} />
        <EstadoVazio icone={UserRound} titulo="Não encontramos esta pessoa">Ela pode ter sido removida ou você não tem acesso.</EstadoVazio>
      </>
    )
  }

  const { contato: c, respostas, historico } = detalhe

  async function excluir() {
    const ok = await confirmar({
      titulo: 'Excluir este pré-cadastro?',
      mensagem: `${c.nome} será removido da pré-venda, junto com o histórico de contatos e as respostas da pesquisa. A exclusão não pode ser desfeita. Se a pessoa só não tem interesse, mude a etapa para "Sem interesse".`,
      confirmar: 'Excluir',
      perigo: true,
    })
    if (!ok) return
    setErroExcluir(null)
    setExcluindo(true)
    const r = await excluirContato(c.id)
    if (r.erro) {
      setErroExcluir(r.erro)
      setExcluindo(false)
      return
    }
    avisar('Pré-cadastro excluído.')
    navegar('/contatos', { replace: true })
  }
  const distribuidor = primeiroNome(perfil?.nome ?? '') || 'da equipe'
  const endereco = [c.logradouro && `${c.logradouro}${c.numero ? `, ${c.numero}` : ''}`, c.complemento, c.bairro, c.cidade && `${c.cidade}${c.uf ? `/${c.uf}` : ''}`]
    .filter(Boolean)
    .join(' · ')

  return (
    <>
      <CabecalhoPagina
        titulo={c.nome}
        descricao={c.nome_social ? `Prefere ser chamado(a) de ${c.nome_social}` : undefined}
        voltar={{ para: '/contatos', rotulo: 'Pré-venda' }}
        selo={<SeloStatus status={c.status} />}
        acoes={
          podeExcluirContato(perfil, c) ? (
            <button type="button" disabled={excluindo} onClick={() => void excluir()} className="btn-fantasma text-red-700 hover:bg-red-50">
              <Trash2 className="size-4" aria-hidden /> Excluir
            </button>
          ) : undefined
        }
      />

      {erroExcluir && <Aviso tom="erro">{erroExcluir}</Aviso>}

      {!c.pode_editar && (
        <Aviso tom="info">Somente leitura. O responsável por este pré-cadastro é {c.responsavel_nome ?? 'outro usuário'}.</Aviso>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <Secao titulo="Falar com a pessoa" descricao={mascararWhatsapp(c.whatsapp)}>
            <div className="flex flex-wrap gap-2">
              <a href={linkWhatsapp(c.whatsapp)} target="_blank" rel="noopener noreferrer" className="btn-destaque">
                <MessageCircle className="size-4" aria-hidden /> Abrir WhatsApp
              </a>
              <a href={`tel:+55${c.whatsapp.replace(/\D/g, '').replace(/^55(?=\d{11}$)/, '')}`} className="btn-secundario">
                <Phone className="size-4" aria-hidden /> Ligar
              </a>
            </div>
            <div>
              <p className="rotulo">Mensagem pronta</p>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {MODELOS_MENSAGEM.map((m) => (
                  <a
                    key={m.id}
                    href={linkWhatsapp(c.whatsapp, m.texto({ nome: c.nome, agendado: c.agendado_para ? formatarDataHora(c.agendado_para) : null, distribuidor }))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secundario btn-pequeno justify-start"
                  >
                    <MessageCircle className="size-4 text-verde-700" aria-hidden /> {m.rotulo}
                  </a>
                ))}
              </div>
            </div>
          </Secao>

          {c.pode_editar && <Agendamento contatoId={c.id} agendado={c.agendado_para} aoMudar={() => void carregar()} />}
          {!c.pode_editar && c.agendado_para && (
            <Secao titulo="Agendamento">
              <p className="flex items-center gap-2 text-sm">
                <CalendarClock className="size-4 text-sky-700" aria-hidden /> <strong>{formatarDataHora(c.agendado_para)}</strong>
              </p>
            </Secao>
          )}

          {c.pode_editar && <FormRegistro contatoId={c.id} status={c.status} aoSalvar={() => void carregar()} />}

          {c.proximo_contato_em && (
            <p className="flex items-center gap-2 rounded-xl bg-amber-50 px-3.5 py-3 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
              <BellRing className="size-4 shrink-0" aria-hidden /> Próximo contato: <strong>{formatarDataHora(c.proximo_contato_em)}</strong>
            </p>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Secao titulo="Dados">
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Dado rotulo="E-mail" valor={c.email} />
              <Dado rotulo="CPF" valor={c.cpf ? mascararCpf(c.cpf) : null} />
              <Dado rotulo="Nascimento" valor={c.data_nascimento ? new Date(`${c.data_nascimento}T12:00:00`).toLocaleDateString('pt-BR') : null} />
              <Dado rotulo="CEP" valor={c.cep ? mascararCep(c.cep) : null} />
              <Dado rotulo="Referência" valor={c.referencia} />
              <Dado rotulo="Origem" valor={c.origem === 'evento' ? `Evento: ${c.evento_nome ?? 'excluído'}` : 'Pesquisa de rua'} />
              <Dado rotulo="Responsável" valor={c.responsavel_nome} />
              <Dado rotulo="Cadastrado em" valor={formatarDataHora(c.criado_em)} />
            </dl>
            {endereco && <Dado rotulo="Endereço" valor={endereco} />}
            {c.ponto_referencia && <Dado rotulo="Ponto de referência" valor={c.ponto_referencia} />}
          </Secao>

          <Secao titulo="Respostas da pesquisa">
            {respostas.length === 0 ? (
              <p className="text-sm text-tinta-600">Nenhuma resposta registrada.</p>
            ) : (
              <dl className="flex flex-col gap-3">
                {respostas.map((r) => (
                  <div key={`${r.secao}-${r.texto}`} className="flex gap-3">
                    <ClipboardList className="mt-0.5 size-4 shrink-0 text-marca-600" aria-hidden />
                    <div className="min-w-0">
                      <dt className="text-[13px] text-tinta-600">{r.texto}</dt>
                      <dd className="text-sm font-medium text-tinta">{textoResposta(r.valor)}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            )}
          </Secao>

          <Secao titulo="Histórico">
            {historico.length === 0 ? (
              <p className="text-sm text-tinta-600">Nenhum contato registrado ainda.</p>
            ) : (
              <ol className="flex flex-col gap-4 border-l border-tinta-200 pl-4">
                {historico.map((h) => (
                  <li key={h.id} className="relative">
                    <span className="absolute -left-[1.4rem] top-1 grid size-3 place-items-center rounded-full bg-white ring-2 ring-marca-500">
                      <History className="size-0" aria-hidden />
                    </span>
                    <p className="text-[13px] font-semibold text-tinta">
                      {TIPO_CONTATO[h.tipo]}
                      <span className="ml-2 font-normal text-tinta-500">{formatarDataHora(h.criado_em)}</span>
                    </p>
                    {h.anotacao && <p className="mt-0.5 whitespace-pre-line text-sm text-tinta-700">{h.anotacao}</p>}
                    {h.status_novo && (
                      <p className="mt-1 text-xs text-tinta-600">
                        Etapa: {h.status_anterior ? `${STATUS[h.status_anterior].rotulo} → ` : ''}
                        <strong>{STATUS[h.status_novo].rotulo}</strong>
                      </p>
                    )}
                    {h.proximo_contato_em && <p className="mt-0.5 text-xs text-amber-800">Retornar em {formatarDataHora(h.proximo_contato_em)}</p>}
                    {h.feito_por_nome && <p className="mt-0.5 text-xs text-tinta-500">por {h.feito_por_nome}</p>}
                  </li>
                ))}
              </ol>
            )}
          </Secao>
        </div>
      </div>
    </>
  )
}
