import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import {
  CalendarClock,
  CircleCheck,
  ClipboardList,
  MessageCircle,
  NotebookPen,
  Phone,
  RotateCcw,
  Trash2,
  UserPlus,
  type LucideIcon,
} from 'lucide-react'
import { Aviso, CabecalhoPagina, Esqueleto } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useFeedback } from '@/hooks/useFeedback'
import {
  excluirContato,
  linkWhatsapp,
  listarFollowups,
  listarRespostasDoContato,
  mudarStatusContato,
  obterContato,
  podeExcluirContato,
  registrarFollowup,
  retornoAtrasado,
  ROTULO_RESULTADO,
  ROTULO_STATUS,
  ROTULO_TIPO,
  TIPOS_MANUAIS,
  type Contato,
  type Followup,
  type ItemPesquisa,
  type ResultadoFollowup,
  type StatusContato,
  type TipoFollowup,
} from '@/lib/contatos'
import { deInputLocal, formatarDataHora, mascararWhatsapp } from '@/lib/formatos'

const ICONE_TIPO: Record<TipoFollowup, LucideIcon> = {
  pesquisa: ClipboardList,
  whatsapp: MessageCircle,
  ligacao: Phone,
  visita: UserPlus,
  reuniao: UserPlus,
  outro: NotebookPen,
}

function Dado({ rotulo, valor }: { rotulo: string; valor: string | null | undefined }) {
  if (!valor) return null
  return (
    <div>
      <dt className="text-xs font-medium text-tinta-600">{rotulo}</dt>
      <dd className="text-sm text-tinta">{valor}</dd>
    </div>
  )
}

function ItemHistorico({ f, itens, primeiro }: { f: Followup; itens?: ItemPesquisa[]; primeiro: boolean }) {
  const Icone = ICONE_TIPO[f.tipo]
  return (
    <li className="relative flex gap-3 pb-5 last:pb-0">
      <span aria-hidden className="absolute bottom-0 left-[15px] top-8 w-px bg-tinta-200 last:hidden" />
      <span
        className={`grid size-8 shrink-0 place-items-center rounded-full ${
          f.tipo === 'pesquisa' ? 'bg-verde-100 text-verde-800' : 'bg-marca-50 text-marca-700'
        }`}
      >
        <Icone className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-tinta">
          {ROTULO_TIPO[f.tipo]}
          {primeiro && <span className="selo ml-2 bg-verde-100 text-verde-800">Primeiro registro</span>}
        </p>
        <p className="text-xs text-tinta-600">
          {formatarDataHora(f.realizado_em)}
          {f.usuario?.nome && ` · ${f.usuario.nome}`}
        </p>
        {f.resultado && <p className="mt-1 text-[13px] font-medium text-tinta-700">{ROTULO_RESULTADO[f.resultado]}</p>}
        {f.observacao && <p className="mt-1 whitespace-pre-line text-[13px] text-tinta-700">{f.observacao}</p>}
        {f.proximo_contato && (
          <p
            className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
              retornoAtrasado(f.proximo_contato) ? 'bg-red-50 text-red-700' : 'bg-marca-50 text-marca-700'
            }`}
          >
            <CalendarClock className="size-3.5" aria-hidden />
            Retorno: {formatarDataHora(f.proximo_contato)}
          </p>
        )}
        {f.tipo === 'pesquisa' && itens && itens.length > 0 && (
          <details className="mt-2 rounded-lg bg-tinta-50 p-3 text-[13px] ring-1 ring-inset ring-tinta-200/60" open>
            <summary className="cursor-pointer font-medium text-marca-700">Respostas da pesquisa</summary>
            <dl className="mt-2 flex flex-col gap-2">
              {itens.map((i) => (
                <div key={i.pergunta}>
                  <dt className="text-xs text-tinta-600">{i.pergunta}</dt>
                  <dd className="font-medium text-tinta">{i.resposta}</dd>
                </div>
              ))}
            </dl>
          </details>
        )}
        {f.tipo === 'pesquisa' && itens && itens.length === 0 && (
          <p className="mt-1 text-[13px] text-tinta-600">Pesquisa enviada sem respostas.</p>
        )}
      </div>
    </li>
  )
}

export default function ContatoDetalhe() {
  const { id = '' } = useParams()
  const navegar = useNavigate()
  const { perfil } = useAuth()
  const { avisar, confirmar } = useFeedback()

  const [contato, setContato] = useState<Contato | null | undefined>(undefined)
  const [historico, setHistorico] = useState<Followup[]>([])
  const [respostas, setRespostas] = useState<Record<string, ItemPesquisa[]>>({})
  const [erro, setErro] = useState<string | null>(null)
  const [erroAcao, setErroAcao] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)

  const [tipo, setTipo] = useState<TipoFollowup>('whatsapp')
  const [resultado, setResultado] = useState<ResultadoFollowup | ''>('')
  const [observacao, setObservacao] = useState('')
  const [retorno, setRetorno] = useState('')
  const [salvando, setSalvando] = useState(false)

  const carregar = useCallback(async () => {
    const [c, h, r] = await Promise.all([obterContato(id), listarFollowups(id), listarRespostasDoContato(id)])
    if (c.dados === null && c.erro) return setErro(c.erro)
    setContato(c.dados)
    if (h.dados) setHistorico(h.dados)
    if (r.dados) setRespostas(r.dados)
    setErro(h.erro ?? r.erro)
  }, [id])

  useEffect(() => {
    void carregar()
  }, [carregar])

  if (contato === null) return <Navigate to="/contatos" replace />

  async function salvarFollowup(e: FormEvent) {
    e.preventDefault()
    if (!perfil || !contato) return
    if (!resultado && !observacao.trim()) return setErroAcao('Informe o resultado ou escreva uma observação.')
    setErroAcao(null)
    setSalvando(true)
    const r = await registrarFollowup(contato.id, perfil.id, {
      tipo,
      resultado,
      observacao,
      proximo_contato_iso: retorno ? deInputLocal(retorno) : null,
    })
    setSalvando(false)
    if (r.erro) return setErroAcao(r.erro)
    setResultado('')
    setObservacao('')
    setRetorno('')
    avisar('Contato registrado.')
    await carregar()
  }

  async function mudarStatus(status: StatusContato, mensagem: string) {
    if (!contato) return
    setErroAcao(null)
    setOcupado(true)
    const r = await mudarStatusContato(contato.id, status, perfil?.id)
    setOcupado(false)
    if (r.erro) return setErroAcao(r.erro)
    avisar(mensagem)
    await carregar()
  }

  async function descartar() {
    if (!contato) return
    const ok = await confirmar({
      titulo: 'Descartar este contato?',
      mensagem: 'Ele sai da lista de contatos em andamento, mas o histórico fica guardado. Para apagar de vez, use Excluir.',
      confirmar: 'Descartar',
      perigo: true,
    })
    if (ok) await mudarStatus('descartado', 'Contato descartado.')
  }

  async function excluir() {
    if (!contato) return
    const ok = await confirmar({
      titulo: 'Excluir este cadastro?',
      mensagem: `${contato.nome_social ?? contato.nome} será removido da pré-venda, junto com o histórico de contatos e as respostas da pesquisa. A exclusão não pode ser desfeita.`,
      confirmar: 'Excluir',
      perigo: true,
    })
    if (!ok) return
    setErroAcao(null)
    setOcupado(true)
    const r = await excluirContato(contato.id)
    if (r.erro) {
      setErroAcao(r.erro)
      setOcupado(false)
      return
    }
    avisar('Cadastro excluído.')
    navegar('/contatos', { replace: true })
  }

  if (erro) {
    return (
      <>
        <CabecalhoPagina titulo="Contato" voltar={{ para: '/contatos', rotulo: 'Contatos' }} />
        <Aviso tom="erro">{erro}</Aviso>
      </>
    )
  }

  if (contato === undefined) {
    return (
      <>
        <Esqueleto className="h-10 w-2/3" />
        <Esqueleto className="h-40 rounded-xl" />
        <Esqueleto className="h-60 rounded-xl" />
      </>
    )
  }

  const status = ROTULO_STATUS[contato.status]
  const admin = perfil?.papel === 'administrador'
  const emAndamento = contato.status === 'novo' || contato.status === 'em_contato'
  const podeRegistrar = emAndamento && (admin || contato.responsavel_id === perfil?.id)
  const temPesquisa = historico.some((h) => h.tipo === 'pesquisa')
  const endereco = [
    [contato.logradouro, contato.numero].filter(Boolean).join(', '),
    contato.complemento,
    contato.bairro,
    [contato.cidade, contato.uf].filter(Boolean).join(' - '),
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <>
      <CabecalhoPagina
        titulo={contato.nome_social ?? contato.nome}
        descricao={contato.nome_social ? contato.nome : undefined}
        voltar={{ para: '/contatos', rotulo: 'Contatos' }}
        selo={<span className={`selo ${status.classe}`}>{status.rotulo}</span>}
        acoes={
          <>
            <a href={linkWhatsapp(contato.whatsapp)} target="_blank" rel="noreferrer" className="btn-secundario">
              <MessageCircle className="size-4" aria-hidden /> WhatsApp
            </a>
            {podeExcluirContato(perfil, contato) && (
              <button type="button" disabled={ocupado} onClick={() => void excluir()} className="btn-fantasma text-red-700 hover:bg-red-50">
                <Trash2 className="size-4" aria-hidden /> Excluir
              </button>
            )}
          </>
        }
      />

      {erroAcao && <Aviso tom="erro">{erroAcao}</Aviso>}

      <section className="cartao p-4 sm:p-5" aria-label="Dados do contato">
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <Dado rotulo="WhatsApp" valor={mascararWhatsapp(contato.whatsapp)} />
          <Dado rotulo="E-mail" valor={contato.email} />
          <Dado
            rotulo="Nascimento"
            valor={contato.data_nascimento ? new Date(`${contato.data_nascimento}T12:00:00`).toLocaleDateString('pt-BR') : null}
          />
          <Dado rotulo="Origem" valor={contato.origem === 'evento' ? `Evento: ${contato.evento?.nome ?? 'removido'}` : 'Pré-cadastro (rua)'} />
          <Dado rotulo="Endereço" valor={endereco} />
          <Dado rotulo="Ponto de referência" valor={contato.ponto_referencia} />
          <Dado rotulo="Indicação" valor={contato.referencia} />
          <Dado rotulo="Observações" valor={contato.observacoes} />
        </dl>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-tinta-100 pt-4">
          {emAndamento && admin && (
            <button type="button" disabled={ocupado} className="btn-destaque btn-pequeno" onClick={() => void mudarStatus('aprovado', 'Contato aprovado.')}>
              <CircleCheck className="size-4" aria-hidden /> Aprovar
            </button>
          )}
          {emAndamento && (admin || contato.responsavel_id === perfil?.id) && (
            <button type="button" disabled={ocupado} className="btn-secundario btn-pequeno" onClick={() => void descartar()}>
              Descartar
            </button>
          )}
          {admin && (contato.status === 'descartado' || contato.status === 'aprovado') && (
            <button type="button" disabled={ocupado} className="btn-secundario btn-pequeno" onClick={() => void mudarStatus('em_contato', 'Contato reaberto.')}>
              <RotateCcw className="size-4" aria-hidden /> Reabrir
            </button>
          )}
        </div>
      </section>

      {podeRegistrar && (
        <form onSubmit={(e) => void salvarFollowup(e)} className="cartao flex flex-col gap-4 p-4 sm:p-5">
          <h2 className="text-base font-semibold text-tinta">Registrar contato</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="rotulo">Como foi o contato</span>
              <select className="campo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoFollowup)}>
                {TIPOS_MANUAIS.map((t) => (
                  <option key={t} value={t}>
                    {ROTULO_TIPO[t]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="rotulo">Resultado</span>
              <select className="campo" value={resultado} onChange={(e) => setResultado(e.target.value as ResultadoFollowup | '')}>
                <option value="">Selecione</option>
                {(Object.keys(ROTULO_RESULTADO) as ResultadoFollowup[]).map((r) => (
                  <option key={r} value={r}>
                    {ROTULO_RESULTADO[r]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="rotulo">Observação</span>
            <textarea className="campo min-h-24" value={observacao} onChange={(e) => setObservacao(e.target.value)} maxLength={1000} placeholder="O que foi conversado, o que o cliente pediu…" />
          </label>
          <label className="block sm:max-w-xs">
            <span className="rotulo">Próximo contato (opcional)</span>
            <input className="campo" type="datetime-local" value={retorno} onChange={(e) => setRetorno(e.target.value)} />
          </label>
          <button type="submit" className="btn-primario sm:w-fit" disabled={salvando}>
            {salvando ? 'Salvando…' : 'Salvar registro'}
          </button>
        </form>
      )}

      <section className="cartao p-4 sm:p-5" aria-label="Histórico de follow-up">
        <h2 className="mb-4 text-base font-semibold text-tinta">Histórico</h2>
        <ol className="flex flex-col">
          {!temPesquisa && (
            <li className="relative flex gap-3 pb-5">
              <span aria-hidden className="absolute bottom-0 left-[15px] top-8 w-px bg-tinta-200" />
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-verde-100 text-verde-800">
                <UserPlus className="size-4" aria-hidden />
              </span>
              <div>
                <p className="text-sm font-semibold text-tinta">
                  Cadastro
                  <span className="selo ml-2 bg-verde-100 text-verde-800">Primeiro registro</span>
                </p>
                <p className="text-xs text-tinta-600">{formatarDataHora(contato.criado_em)}</p>
                <p className="mt-1 text-[13px] text-tinta-700">
                  {contato.origem === 'evento' ? `Cadastrou-se pelo evento ${contato.evento?.nome ?? ''}, sem responder a pesquisa.` : 'Pré-cadastro feito pela equipe.'}
                </p>
              </div>
            </li>
          )}
          {historico.map((f, i) => (
            <ItemHistorico key={f.id} f={f} itens={f.resposta_id ? respostas[f.resposta_id] : undefined} primeiro={temPesquisa && i === 0 && f.tipo === 'pesquisa'} />
          ))}
        </ol>
      </section>
    </>
  )
}
