import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CalendarClock, CheckCircle2, Loader2, MapPin, Pencil } from 'lucide-react'
import { Aviso } from '@/components/ui'
import BlocoLocalizacao from '@/components/publico/BlocoLocalizacao'
import { Entrada, Selecao } from '@/components/publico/Entrada'
import PerguntaCampo from '@/components/publico/PerguntaCampo'
import {
  ajustarNome,
  buscarCep,
  chaveErroPergunta,
  respostaPreenchida,
  type Erros,
  type EventoAberto,
  type Formulario,
} from '@/lib/cadastroPublico'
import { formatarDataHora, mascararCep, mascararCpf, mascararWhatsapp, somenteDigitos } from '@/lib/formatos'

type Mudar = (campos: Partial<Formulario>) => void

const UFS = [
  'AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR', 'RJ', 'RN',
  'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO',
]

/** Moldura de cada passo: título (recebe o foco ao entrar) e cartão com os campos. */
export function Passo({ titulo, descricao, children }: { titulo: string; descricao?: string; children: ReactNode }) {
  return (
    <section className="cartao animate-surgir flex flex-col gap-5 p-5 sm:p-7">
      <header>
        <h2 id="titulo-passo" tabIndex={-1} className="text-xl font-extrabold tracking-tight text-tinta outline-none">
          {titulo}
        </h2>
        {descricao && <p className="mt-1 text-sm text-tinta-600">{descricao}</p>}
      </header>
      {children}
    </section>
  )
}

/* ---------------------------------- Início ---------------------------------- */

export function PassoIntro({ evento, rotulos }: { evento: EventoAberto; rotulos: string[] }) {
  return (
    <section className="cartao animate-surgir flex flex-col gap-4 p-5 sm:p-8">
      <h1 id="titulo-passo" tabIndex={-1} className="text-2xl font-extrabold tracking-tight text-tinta outline-none sm:text-3xl">
        {evento.nome}
      </h1>
      <div className="flex flex-col gap-1.5 text-sm text-tinta-600">
        {evento.local && (
          <p className="flex items-center gap-2">
            <MapPin className="size-4 shrink-0 text-marca-600" aria-hidden /> {evento.local}
          </p>
        )}
        <p className="flex items-center gap-2">
          <CalendarClock className="size-4 shrink-0 text-marca-600" aria-hidden /> Cadastros abertos até{' '}
          {formatarDataHora(evento.valido_ate)}
        </p>
      </div>
      {evento.descricao && <p className="text-tinta-700">{evento.descricao}</p>}

      <div>
        <p className="mb-2 text-sm font-bold text-tinta">Como funciona</p>
        <ol className="flex flex-col gap-2">
          {rotulos.map((r, i) => (
            <li key={r} className="flex items-center gap-3 text-sm text-tinta-700">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-marca-100 text-xs font-bold text-marca-700">
                {i + 1}
              </span>
              {r}
            </li>
          ))}
        </ol>
      </div>

      <Aviso tom="info">Nada é enviado até você aceitar o termo de privacidade, no último passo.</Aviso>
    </section>
  )
}

/* ----------------------------------- Dados ---------------------------------- */

export function PassoDados({ form, erros, mudar }: { form: Formulario; erros: Erros; mudar: Mudar }) {
  const hoje = new Date().toISOString().slice(0, 10)
  return (
    <Passo titulo="Seus dados" descricao="Para a equipe da Bem Aviv poder falar com você.">
      <Entrada
        id="nome"
        rotulo="Nome completo"
        value={form.nome}
        onChange={(e) => mudar({ nome: e.target.value.toLocaleUpperCase('pt-BR') })}
        className="uppercase placeholder:normal-case"
        erro={erros.nome}
        autoComplete="name"
        maxLength={120}
      />
      <Entrada
        id="nome-social"
        rotulo="Como prefere ser chamado"
        value={form.nomeSocial}
        onChange={(e) => mudar({ nomeSocial: e.target.value.toLocaleUpperCase('pt-BR') })}
        className="uppercase"
        maxLength={120}
        autoComplete="nickname"
      />
      <Entrada
        id="whatsapp"
        rotulo="WhatsApp"
        type="tel"
        inputMode="tel"
        placeholder="(48) 9 9999-9999"
        value={form.whatsapp}
        onChange={(e) => mudar({ whatsapp: mascararWhatsapp(e.target.value) })}
        erro={erros.whatsapp}
        name="tel"
        autoComplete="tel-national"
        maxLength={16}
      />
      <Entrada
        id="email"
        rotulo="E-mail"
        opcional
        type="email"
        inputMode="email"
        value={form.email}
        onChange={(e) => mudar({ email: e.target.value.trim().toLowerCase() })}
        erro={erros.email}
        autoComplete="email"
        autoCapitalize="none"
      />
      <Entrada
        id="cpf"
        rotulo="CPF"
        inputMode="numeric"
        placeholder="000.000.000-00"
        value={form.cpf}
        onChange={(e) => mudar({ cpf: mascararCpf(e.target.value) })}
        erro={erros.cpf}
        autoComplete="off"
        maxLength={14}
      />
      <Entrada
        id="nascimento"
        rotulo="Data de nascimento"
        type="date"
        max={hoje}
        value={form.nascimento}
        onChange={(e) => mudar({ nascimento: e.target.value })}
        erro={erros.nascimento}
        autoComplete="bday"
      />
      {/* Campo-isca contra robôs: invisível para pessoas. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0">
        <label>
          Não preencha este campo
          <input
            tabIndex={-1}
            autoComplete="off"
            name="site"
            value={form.site}
            onChange={(e) => mudar({ site: e.target.value })}
          />
        </label>
      </div>
    </Passo>
  )
}

/* --------------------------------- Endereço --------------------------------- */

type StatusCep = 'ocioso' | 'buscando' | 'achou' | 'nao_encontrado' | 'falha'

export function PassoEndereco({ form, erros, mudar }: { form: Formulario; erros: Erros; mudar: Mudar }) {
  const [status, setStatus] = useState<StatusCep>('ocioso')
  const numeroRef = useRef<HTMLInputElement>(null)
  const cepDigitos = somenteDigitos(form.cep)

  // Com 8 números, busca o endereço sozinho.
  useEffect(() => {
    if (cepDigitos.length !== 8) return
    const controle = new AbortController()
    setStatus('buscando')
    void buscarCep(cepDigitos, controle.signal).then((r) => {
      if (controle.signal.aborted) return
      if (r.ok) {
        mudar({ ...r.endereco })
        setStatus('achou')
        numeroRef.current?.focus()
      } else {
        setStatus(r.motivo)
      }
    })
    return () => controle.abort()
  }, [cepDigitos, mudar])

  const dicaCep =
    cepDigitos.length === 8 && status === 'buscando'
      ? 'Buscando o endereço…'
      : status === 'achou' && cepDigitos.length === 8
        ? 'Endereço encontrado. Confira e complete o número.'
        : status === 'nao_encontrado' && cepDigitos.length === 8
          ? 'CEP não encontrado. Preencha o endereço abaixo.'
          : status === 'falha' && cepDigitos.length === 8
            ? 'Não foi possível buscar o CEP agora. Preencha o endereço abaixo.'
            : (
                <>
                  Não sabe o CEP?{' '}
                  <a
                    href="https://buscacepinter.correios.com.br/app/endereco/index.php"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-marca-700 underline"
                  >
                    Consulte nos Correios
                  </a>
                  .
                </>
              )

  return (
    <Passo titulo="Onde você mora" descricao="Usamos o endereço para agendar o atendimento. Todos os campos são opcionais.">
      <Entrada
        id="cep"
        rotulo="CEP"
        type="tel"
        inputMode="numeric"
        placeholder="00000-000"
        value={form.cep}
        onChange={(e) => {
          setStatus('ocioso')
          mudar({ cep: mascararCep(e.target.value) })
        }}
        erro={erros.cep}
        dica={dicaCep}
        autoComplete="postal-code"
        maxLength={9}
        extra={
          cepDigitos.length === 8 && status === 'buscando' ? (
            <Loader2 className="absolute right-3.5 top-1/2 size-5 -translate-y-1/2 animate-spin text-marca-600" aria-hidden />
          ) : status === 'achou' && cepDigitos.length === 8 ? (
            <CheckCircle2 className="absolute right-3.5 top-1/2 size-5 -translate-y-1/2 text-verde-600" aria-hidden />
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
        <Entrada
          id="logradouro"
          rotulo="Rua, avenida…"
          value={form.logradouro}
          onChange={(e) => mudar({ logradouro: e.target.value.toLocaleUpperCase('pt-BR') })}
          className="uppercase placeholder:normal-case"
          autoComplete="address-line1"
          maxLength={160}
        />
        <Entrada
          id="numero"
          rotulo="Número"
          ref={numeroRef}
          value={form.numero}
          onChange={(e) => mudar({ numero: e.target.value.toLocaleUpperCase('pt-BR') })}
          className="uppercase placeholder:normal-case"
          dica='Sem número? Escreva "s/n".'
          autoComplete="off"
          maxLength={20}
        />
      </div>
      <Entrada
        id="complemento"
        rotulo="Complemento"
        opcional
        placeholder="Apto, bloco, casa dos fundos…"
        value={form.complemento}
        onChange={(e) => mudar({ complemento: e.target.value.toLocaleUpperCase('pt-BR') })}
          className="uppercase placeholder:normal-case"
        autoComplete="address-line2"
        maxLength={80}
      />
      <Entrada
        id="bairro"
        rotulo="Bairro"
        value={form.bairro}
        onChange={(e) => mudar({ bairro: e.target.value.toLocaleUpperCase('pt-BR') })}
          className="uppercase placeholder:normal-case"
        autoComplete="address-level3"
        maxLength={80}
      />
      <div className="grid grid-cols-[1fr_6rem] gap-4">
        <Entrada
          id="cidade"
          rotulo="Cidade"
          value={form.cidade}
          onChange={(e) => mudar({ cidade: e.target.value.toLocaleUpperCase('pt-BR') })}
          className="uppercase placeholder:normal-case"
          autoComplete="address-level2"
          maxLength={80}
        />
        <Selecao id="uf" rotulo="UF" value={form.uf} onChange={(e) => mudar({ uf: e.target.value })} autoComplete="address-level1">
          <option value="">—</option>
          {UFS.map((uf) => (
            <option key={uf} value={uf}>
              {uf}
            </option>
          ))}
        </Selecao>
      </div>
      <Entrada
        id="ponto-referencia"
        rotulo="Ponto de referência"
        opcional
        placeholder="Ex.: perto da padaria, portão azul"
        value={form.pontoReferencia}
        onChange={(e) => mudar({ pontoReferencia: e.target.value.toLocaleUpperCase('pt-BR') })}
          className="uppercase placeholder:normal-case"
        autoComplete="off"
        maxLength={160}
      />

      <BlocoLocalizacao posicao={form.posicao} aoMudar={(posicao) => mudar({ posicao })} />
    </Passo>
  )
}

/* ---------------------------------- Pesquisa --------------------------------- */

export function PassoPesquisa({
  evento,
  form,
  erros,
  mudar,
}: {
  evento: EventoAberto
  form: Formulario
  erros: Erros
  mudar: Mudar
}) {
  // Agrupa perguntas consecutivas da mesma seção.
  const grupos: { secao: string | null; perguntas: typeof evento.perguntas }[] = []
  for (const p of evento.perguntas) {
    const ultimo = grupos[grupos.length - 1]
    if (ultimo && ultimo.secao === p.secao) ultimo.perguntas.push(p)
    else grupos.push({ secao: p.secao, perguntas: [p] })
  }

  return (
    <div className="flex flex-col gap-4">
      <Passo titulo={evento.pesquisa.nome} descricao="Responda com calma. As perguntas com * são obrigatórias.">
        {grupos.length === 1 && (
          <div className="flex flex-col gap-6">
            {grupos[0]?.perguntas.map((p) => (
              <PerguntaCampo
                key={p.id}
                pergunta={p}
                valor={form.respostas[p.id]}
                erro={erros[chaveErroPergunta(p.id)]}
                aoMudar={(v) => mudar({ respostas: definir(form.respostas, p.id, v) })}
              />
            ))}
          </div>
        )}
      </Passo>

      {grupos.length > 1 &&
        grupos.map((g, i) => (
          <section key={`${g.secao}-${i}`} className="cartao animate-surgir flex flex-col gap-6 p-5 sm:p-7">
            {g.secao && <h3 className="text-base font-bold text-marca-700">{g.secao}</h3>}
            {g.perguntas.map((p) => (
              <PerguntaCampo
                key={p.id}
                pergunta={p}
                valor={form.respostas[p.id]}
                erro={erros[chaveErroPergunta(p.id)]}
                aoMudar={(v) => mudar({ respostas: definir(form.respostas, p.id, v) })}
              />
            ))}
          </section>
        ))}
    </div>
  )
}

function definir(atuais: Formulario['respostas'], id: string, valor: Formulario['respostas'][string] | undefined) {
  const novas = { ...atuais }
  if (valor === undefined) delete novas[id]
  else novas[id] = valor
  return novas
}

/* -------------------------------- Confirmação -------------------------------- */

function Linha({ rotulo, valor, aoEditar }: { rotulo: string; valor: string; aoEditar: () => void }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-tinta-500">{rotulo}</p>
        <p className="break-words text-sm text-tinta">{valor}</p>
      </div>
      <button type="button" onClick={aoEditar} className="btn-fantasma btn-pequeno shrink-0">
        <Pencil className="size-3.5" aria-hidden /> Alterar
      </button>
    </div>
  )
}

export function PassoConfirmacao({
  evento,
  form,
  erros,
  mudar,
  editar,
}: {
  evento: EventoAberto
  form: Formulario
  erros: Erros
  mudar: Mudar
  editar: (passo: 'dados' | 'endereco' | 'pesquisa') => void
}) {
  const endereco = [
    [form.logradouro, form.numero].filter(Boolean).join(', '),
    form.complemento,
    form.bairro,
    [form.cidade, form.uf].filter(Boolean).join('/'),
  ]
    .filter(Boolean)
    .join(' · ')
  const respondidas = evento.perguntas.filter((p) => respostaPreenchida(form.respostas[p.id])).length

  return (
    <Passo titulo="Confirmar e enviar" descricao="Confira seus dados e aceite o termo de privacidade.">
      <div className="divide-y divide-tinta-100 rounded-xl bg-fundo/60 px-4 ring-1 ring-inset ring-tinta-100">
        <Linha
          rotulo="Contato"
          valor={[ajustarNome(form.nome), form.whatsapp, form.email].filter(Boolean).join(' · ')}
          aoEditar={() => editar('dados')}
        />
        <Linha
          rotulo="Endereço"
          valor={[endereco || 'Não informado', form.posicao ? 'localização compartilhada' : ''].filter(Boolean).join(' · ')}
          aoEditar={() => editar('endereco')}
        />
        {evento.perguntas.length > 0 && (
          <Linha
            rotulo="Pesquisa"
            valor={`${respondidas} de ${evento.perguntas.length} perguntas respondidas`}
            aoEditar={() => editar('pesquisa')}
          />
        )}
      </div>

      <div>
        <p className="rotulo">Termo de privacidade (LGPD)</p>
        <div
          tabIndex={0}
          role="region"
          aria-label="Texto do termo de privacidade"
          className="max-h-56 overflow-y-auto whitespace-pre-line rounded-xl border border-tinta-200 bg-white p-4 text-sm leading-relaxed text-tinta-700"
        >
          {evento.lgpd.texto}
        </div>
        <p className="mt-1.5 text-xs text-tinta-500">Versão {evento.lgpd.versao} do termo.</p>
      </div>

      <div>
        <label className="relative block cursor-pointer">
          <input
            id="lgpd"
            type="checkbox"
            checked={form.lgpd}
            onChange={(e) => mudar({ lgpd: e.target.checked })}
            data-erro={erros.lgpd ? 'true' : undefined}
            aria-invalid={erros.lgpd ? true : undefined}
            aria-describedby={erros.lgpd ? 'lgpd-erro' : undefined}
            className="peer sr-only"
          />
          <span
            className={`flex items-start gap-3 rounded-xl border bg-white p-3.5 text-sm text-tinta transition peer-checked:border-marca-600 peer-checked:bg-marca-50 peer-focus-visible:ring-4 peer-focus-visible:ring-marca-500/25 ${
              erros.lgpd ? 'border-red-500' : 'border-tinta-200'
            }`}
          >
            <span
              aria-hidden
              className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-2 ${
                form.lgpd ? 'border-marca-600 bg-marca-600' : 'border-tinta-300 bg-white'
              }`}
            >
              {form.lgpd && (
                <svg viewBox="0 0 12 12" className="size-3 text-white" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M2.5 6.2 5 8.7l4.5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </span>
            <span>Li e concordo com o tratamento dos meus dados e das minhas respostas, nos termos acima.</span>
          </span>
        </label>
        {erros.lgpd && (
          <p id="lgpd-erro" role="alert" className="mt-2 text-xs font-medium text-red-700">
            {erros.lgpd}
          </p>
        )}
      </div>
    </Passo>
  )
}

/* ------------------------------ Barra de navegação ----------------------------- */

export function BarraNavegacao({
  aoVoltar,
  rotulo,
  enviando,
}: {
  aoVoltar?: () => void
  rotulo: string
  enviando?: boolean
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-tinta-200/80 bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
      <div className="mx-auto flex max-w-xl gap-3">
        {aoVoltar && (
          <button type="button" onClick={aoVoltar} disabled={enviando} className="btn-secundario">
            Voltar
          </button>
        )}
        <button type="submit" disabled={enviando} className="btn-primario flex-1 text-base">
          {enviando && <Loader2 className="size-5 animate-spin" aria-hidden />}
          {enviando ? 'Enviando…' : rotulo}
        </button>
      </div>
    </div>
  )
}
