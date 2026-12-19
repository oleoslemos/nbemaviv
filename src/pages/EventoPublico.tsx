import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CalendarClock, CalendarX, CircleCheck, CloudOff, SearchX, UserCheck } from 'lucide-react'
import { Aviso, Esqueleto } from '@/components/ui'
import Mensagem from '@/components/publico/Mensagem'
import {
  BarraNavegacao,
  PassoConfirmacao,
  PassoDados,
  PassoEndereco,
  PassoIntro,
  PassoPesquisa,
} from '@/components/publico/Passos'
import Progresso from '@/components/publico/Progresso'
import TelaPublica from '@/components/publico/TelaPublica'
import {
  FORMULARIO_VAZIO,
  obterEventoPublico,
  registrarCadastro,
  validarConfirmacao,
  validarDados,
  validarEndereco,
  validarPesquisa,
  type Erros,
  type EventoAberto,
  type EventoPublicoDados,
  type Formulario,
} from '@/lib/cadastroPublico'
import { primeiroNome } from '@/lib/formatos'

type IdPasso = 'intro' | 'dados' | 'endereco' | 'pesquisa' | 'confirmar'

const ROTULO: Record<IdPasso, string> = {
  intro: 'Início',
  dados: 'Seus dados',
  endereco: 'Endereço',
  pesquisa: 'Pesquisa',
  confirmar: 'Confirmação',
}

const FECHADO: Record<string, { icone: typeof CalendarX; texto: string }> = {
  inativo: { icone: CalendarX, texto: 'Este evento não está recebendo cadastros no momento.' },
  nao_iniciado: { icone: CalendarClock, texto: 'O cadastro deste evento ainda não começou. Volte mais tarde.' },
  encerrado: { icone: CalendarX, texto: 'O prazo de cadastro deste evento terminou.' },
  lotado: { icone: CalendarX, texto: 'As vagas de cadastro deste evento acabaram.' },
}

/** Leva o foco ao primeiro campo com erro, para a pessoa ver o que falta. */
function focarPrimeiroErro() {
  const alvo = document.querySelector<HTMLElement>('[data-erro="true"]')
  alvo?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  alvo?.focus({ preventScroll: true })
}

// Página aberta pelo QR code do evento: formulário em passos (dados, endereço, pesquisa e LGPD).
export default function EventoPublico() {
  const { slug = '' } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()

  const [evento, setEvento] = useState<EventoPublicoDados | null>(null)
  const [erroCarga, setErroCarga] = useState<string | null>(null)
  const [recarga, setRecarga] = useState(0)

  const [form, setForm] = useState<Formulario>(FORMULARIO_VAZIO)
  const [maxPasso, setMaxPasso] = useState(0)
  const [mostrarErros, setMostrarErros] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erroEnvio, setErroEnvio] = useState<string | null>(null)
  const [fim, setFim] = useState<{ tipo: 'ok' | 'duplicado'; nome: string } | null>(null)

  useEffect(() => {
    let vigente = true
    setEvento(null)
    setErroCarga(null)
    void obterEventoPublico(slug).then((r) => {
      if (!vigente) return
      if (r.dados === null) setErroCarga(r.erro)
      else setEvento(r.dados)
    })
    return () => {
      vigente = false
    }
  }, [slug, recarga])

  const aberto: EventoAberto | null = evento?.encontrado && evento.aberto ? evento : null

  const passos = useMemo<IdPasso[]>(
    () =>
      aberto
        ? ['intro', 'dados', 'endereco', ...(aberto.perguntas.length > 0 ? (['pesquisa'] as const) : []), 'confirmar']
        : [],
    [aberto],
  )

  // O passo fica na barra de endereço (?p=2): o botão "voltar" do celular volta um passo, não sai do formulário.
  const pedido = Number.parseInt(params.get('p') ?? '0', 10)
  const indice = Math.max(0, Math.min(Number.isNaN(pedido) ? 0 : pedido, maxPasso, passos.length - 1))
  const idPasso: IdPasso = passos[indice] ?? 'intro'

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    document.getElementById('titulo-passo')?.focus({ preventScroll: true })
  }, [idPasso, fim, evento])

  useEffect(() => {
    if (!aberto) return
    document.title = `${aberto.nome} · Bem Aviv`
    return () => {
      document.title = 'Bem Aviv · Saúde e Longevidade'
    }
  }, [aberto])

  const errosPasso = useMemo<Erros>(() => {
    if (!aberto) return {}
    switch (idPasso) {
      case 'dados':
        return validarDados(form)
      case 'endereco':
        return validarEndereco(form)
      case 'pesquisa':
        return validarPesquisa(aberto.perguntas, form.respostas)
      case 'confirmar':
        return validarConfirmacao(form)
      default:
        return {}
    }
  }, [aberto, idPasso, form])
  const erros = mostrarErros ? errosPasso : {}

  const mudar = useCallback((campos: Partial<Formulario>) => setForm((f) => ({ ...f, ...campos })), [])

  function irPara(i: number, substituir = false) {
    setMaxPasso((m) => Math.max(m, i))
    setMostrarErros(false)
    navigate({ search: i === 0 ? '' : `?p=${i}` }, { replace: substituir })
  }

  function concluir(tipo: 'ok' | 'duplicado') {
    setFim({ tipo, nome: primeiroNome(form.nome) })
    setForm(FORMULARIO_VAZIO) // não deixa dados pessoais na tela de um aparelho compartilhado
    setMaxPasso(0)
    navigate({ search: '' }, { replace: true })
  }

  function novoCadastro() {
    setFim(null)
    setForm(FORMULARIO_VAZIO)
    setMaxPasso(0)
    setErroEnvio(null)
  }

  async function enviar(evt: EventoAberto) {
    setErroEnvio(null)
    if (form.site.trim() !== '') {
      concluir('ok') // robô: finge que deu certo, sem gravar nada
      return
    }
    setEnviando(true)
    const r = await registrarCadastro(slug, form, evt.perguntas)
    setEnviando(false)
    if (r.ok) return concluir('ok')
    if (r.codigo === 'duplicado') return concluir('duplicado')
    if (r.codigo === 'indisponivel') {
      setRecarga((n) => n + 1) // o evento fechou enquanto a pessoa preenchia
      return
    }
    setErroEnvio(r.mensagem)
    if (r.codigo === 'whatsapp' || r.codigo === 'nome' || r.codigo === 'cpf' || r.codigo === 'nascimento') irPara(passos.indexOf('dados'), true)
    if (r.codigo === 'horario') irPara(passos.indexOf('pesquisa'), true)
  }

  function continuar(e: FormEvent) {
    e.preventDefault()
    if (!aberto) return
    if (Object.keys(errosPasso).length > 0) {
      setMostrarErros(true)
      requestAnimationFrame(focarPrimeiroErro)
      return
    }
    if (idPasso === 'confirmar') void enviar(aberto)
    else irPara(indice + 1)
  }

  /* ------------------------------------ telas ----------------------------------- */

  let conteudo
  if (erroCarga) {
    conteudo = (
      <Mensagem
        icone={CloudOff}
        titulo="Sem conexão"
        acao={
          <button type="button" onClick={() => setRecarga((n) => n + 1)} className="btn-primario">
            Tentar de novo
          </button>
        }
      >
        {erroCarga}
      </Mensagem>
    )
  } else if (!evento) {
    conteudo = (
      <div className="cartao flex flex-col gap-3 p-6" role="status" aria-label="Carregando">
        <Esqueleto className="h-8 w-2/3" />
        <Esqueleto className="h-4 w-1/2" />
        <Esqueleto className="h-24" />
      </div>
    )
  } else if (!evento.encontrado) {
    conteudo = (
      <Mensagem icone={SearchX} titulo="Evento não encontrado">
        Confira o QR code ou o link que você recebeu.
      </Mensagem>
    )
  } else if (!evento.aberto) {
    const { icone, texto } = FECHADO[evento.situacao] ?? { icone: CalendarX, texto: 'Cadastro indisponível.' }
    conteudo = (
      <Mensagem icone={icone} titulo={evento.nome}>
        {texto}
      </Mensagem>
    )
  } else if (fim) {
    conteudo =
      fim.tipo === 'ok' ? (
        <Mensagem
          icone={CircleCheck}
          tom="sucesso"
          titulo={fim.nome ? `Tudo certo, ${fim.nome}!` : 'Tudo certo!'}
          acao={
            <button type="button" onClick={novoCadastro} className="btn-secundario mt-2">
              Cadastrar outra pessoa
            </button>
          }
        >
          Recebemos o seu cadastro. A equipe da Bem Aviv poderá entrar em contato pelo WhatsApp informado.
        </Mensagem>
      ) : (
        <Mensagem
          icone={UserCheck}
          tom="sucesso"
          titulo="Você já está cadastrado(a)"
          acao={
            <button type="button" onClick={novoCadastro} className="btn-secundario mt-2">
              Cadastrar outra pessoa
            </button>
          }
        >
          Este WhatsApp já foi cadastrado neste evento, então não precisa preencher de novo.
        </Mensagem>
      )
  } else if (aberto) {
    const rotulos = passos.slice(1).map((p) => ROTULO[p])
    conteudo = (
      <form onSubmit={continuar} noValidate className="flex flex-col gap-5">
        {idPasso === 'intro' && <PassoIntro evento={aberto} rotulos={rotulos} />}
        {idPasso === 'dados' && <PassoDados form={form} erros={erros} mudar={mudar} />}
        {idPasso === 'endereco' && <PassoEndereco form={form} erros={erros} mudar={mudar} />}
        {idPasso === 'pesquisa' && <PassoPesquisa evento={aberto} form={form} erros={erros} mudar={mudar} />}
        {idPasso === 'confirmar' && (
          <PassoConfirmacao
            evento={aberto}
            form={form}
            erros={erros}
            mudar={mudar}
            editar={(passo) => irPara(passos.indexOf(passo), true)}
          />
        )}

        {Object.keys(erros).length > 0 && idPasso !== 'confirmar' && (
          <Aviso tom="erro">Confira os campos destacados para continuar.</Aviso>
        )}
        {erroEnvio && <Aviso tom="erro">{erroEnvio}</Aviso>}

        <BarraNavegacao
          aoVoltar={idPasso === 'intro' ? undefined : () => irPara(indice - 1, true)}
          rotulo={idPasso === 'intro' ? 'Começar cadastro' : idPasso === 'confirmar' ? 'Enviar cadastro' : 'Continuar'}
          enviando={enviando}
        />
      </form>
    )
  }

  const mostrandoPassos = Boolean(aberto) && !fim && !erroCarga
  const topo =
    mostrandoPassos && idPasso !== 'intro' ? (
      <Progresso rotulos={passos.slice(1).map((p) => ROTULO[p])} atual={indice} />
    ) : undefined

  return <TelaPublica topo={topo}>{conteudo}</TelaPublica>
}
