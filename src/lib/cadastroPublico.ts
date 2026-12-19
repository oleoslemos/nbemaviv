import { calcularIdade, cpfValido, somenteDigitos } from '@/lib/formatos'
import { supabase } from '@/lib/supabase'
import type { Resposta } from '@/types'

/* ---------- Dados que o banco devolve para montar o formulário ---------- */

export type TipoPergunta = 'texto' | 'unica' | 'multipla' | 'nota' | 'data_hora'

export type Pergunta = {
  id: string
  ordem: number
  secao: string | null
  texto: string
  tipo: TipoPergunta
  opcoes: string[]
  obrigatoria: boolean
}

export type EventoAberto = {
  encontrado: true
  aberto: true
  nome: string
  descricao: string | null
  local: string | null
  valido_ate: string
  pesquisa: { id: string; nome: string }
  perguntas: Pergunta[]
  lgpd: { versao: number; texto: string }
}
export type EventoFechado = { encontrado: true; aberto: false; situacao: string; nome: string }
export type EventoNaoEncontrado = { encontrado: false }
export type EventoPublicoDados = EventoAberto | EventoFechado | EventoNaoEncontrado

export async function obterEventoPublico(slug: string): Promise<Resposta<EventoPublicoDados>> {
  const { data, error } = await supabase.rpc('bemaviv_obter_evento_publico', { p_slug: slug })
  if (error || !data) {
    return { dados: null, erro: 'Não foi possível carregar o evento. Confira sua conexão e tente de novo.' }
  }
  return { dados: data as EventoPublicoDados, erro: null }
}

/* ---------- O que a pessoa preenche ---------- */

export type Posicao = { latitude: number; longitude: number; precisao: number }
export type ValorResposta = string | string[] | number

export type Formulario = {
  nome: string
  nomeSocial: string
  whatsapp: string
  email: string
  cpf: string
  nascimento: string
  /** Campo-isca: pessoas não veem; robôs preenchem. */
  site: string
  cep: string
  logradouro: string
  numero: string
  complemento: string
  bairro: string
  cidade: string
  uf: string
  pontoReferencia: string
  posicao: Posicao | null
  respostas: Record<string, ValorResposta>
  lgpd: boolean
}

export const FORMULARIO_VAZIO: Formulario = {
  nome: '',
  nomeSocial: '',
  whatsapp: '',
  email: '',
  cpf: '',
  nascimento: '',
  site: '',
  cep: '',
  logradouro: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: '',
  uf: '',
  pontoReferencia: '',
  posicao: null,
  respostas: {},
  lgpd: false,
}

/* ---------- Validação (uma função por passo) ---------- */

export type Erros = Record<string, string>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** 10 dígitos (fixo) ou 11 (celular, que começa com 9), com DDD de 11 a 99. */
export function whatsappValido(digitos: string): boolean {
  if (digitos.length !== 10 && digitos.length !== 11) return false
  if (!/^[1-9][1-9]/.test(digitos)) return false
  return digitos.length === 10 || digitos[2] === '9'
}

export function validarDados(f: Formulario): Erros {
  const e: Erros = {}
  if (f.nome.trim().length < 3) e.nome = 'Informe seu nome completo.'
  if (!whatsappValido(somenteDigitos(f.whatsapp))) {
    e.whatsapp = 'Informe o WhatsApp com DDD, por exemplo (48) 9 9999-9999.'
  }
  if (f.email.trim() && !EMAIL.test(f.email.trim())) e.email = 'Esse e-mail não parece válido.'
  if (f.cpf.trim() && !cpfValido(f.cpf)) e.cpf = 'Confira o CPF: ele não parece válido.'
  if (!f.nascimento) {
    e.nascimento = 'Informe a data de nascimento.'
  } else {
    const idade = calcularIdade(f.nascimento)
    if (idade === null || idade < 0 || idade > 120) e.nascimento = 'Confira a data de nascimento.'
    else if (idade < 18) e.nascimento = 'Menores de 18 anos precisam que um responsável faça o cadastro.'
  }
  return e
}

export function validarEndereco(f: Formulario): Erros {
  const e: Erros = {}
  const cep = somenteDigitos(f.cep)
  if (cep && cep.length !== 8) e.cep = 'O CEP tem 8 números.'
  return e
}

export const chaveErroPergunta = (id: string) => `p:${id}`

export function respostaPreenchida(v: ValorResposta | undefined): boolean {
  if (v === undefined) return false
  if (typeof v === 'string') return v.trim() !== ''
  if (Array.isArray(v)) return v.length > 0
  return Number.isFinite(v)
}

export function validarPesquisa(perguntas: Pergunta[], respostas: Record<string, ValorResposta>): Erros {
  const e: Erros = {}
  for (const p of perguntas) {
    if (p.obrigatoria && !respostaPreenchida(respostas[p.id])) {
      e[chaveErroPergunta(p.id)] = p.tipo === 'texto' || p.tipo === 'data_hora' ? 'Preencha esta resposta.' : 'Escolha uma resposta.'
    }
  }
  return e
}

export function validarConfirmacao(f: Formulario): Erros {
  return f.lgpd ? {} : { lgpd: 'Para enviar, é preciso aceitar o termo de privacidade.' }
}

/* ---------- Envio ---------- */

/** Nomes sempre em MAIÚSCULAS e sem espaços sobrando: é assim que ficam salvos no banco. */
export function ajustarNome(nome: string): string {
  return nome.trim().replace(/\s+/g, ' ').toLocaleUpperCase('pt-BR')
}

/** Texto livre sempre em MAIÚSCULAS, sem espaços sobrando nas pontas. */
const maiusculas = (valor: string): string => valor.trim().toLocaleUpperCase('pt-BR')

export function montarContato(f: Formulario): Record<string, unknown> {
  return {
    nome: ajustarNome(f.nome),
    nome_social: ajustarNome(f.nomeSocial),
    // Sempre com o DDI 55, como no cadastro de usuários.
    whatsapp: `55${somenteDigitos(f.whatsapp)}`,
    email: f.email.trim().toLowerCase(),
    cpf: somenteDigitos(f.cpf),
    data_nascimento: f.nascimento,
    cep: somenteDigitos(f.cep),
    logradouro: maiusculas(f.logradouro),
    numero: maiusculas(f.numero),
    complemento: maiusculas(f.complemento),
    bairro: maiusculas(f.bairro),
    cidade: maiusculas(f.cidade),
    uf: f.uf,
    ponto_referencia: maiusculas(f.pontoReferencia),
    latitude: f.posicao?.latitude ?? null,
    longitude: f.posicao?.longitude ?? null,
    lgpd_aceito: f.lgpd,
  }
}

/** Só as perguntas respondidas, indexadas pelo id da pergunta. */
export function montarRespostas(perguntas: Pergunta[], respostas: Record<string, ValorResposta>) {
  const saida: Record<string, ValorResposta> = {}
  for (const p of perguntas) {
    const v = respostas[p.id]
    if (!respostaPreenchida(v) || v === undefined) continue
    // Agenda em horário de Brasília (UTC-3, sem horário de verão): o servidor confere o horário exato.
    if (typeof v === 'string') saida[p.id] = p.tipo === 'data_hora' ? new Date(`${v}:00-03:00`).toISOString() : p.tipo === 'texto' ? maiusculas(v) : v.trim()
    else saida[p.id] = v
  }
  return saida
}

export type ResultadoEnvio =
  | { ok: true }
  | { ok: false; codigo: 'duplicado' | 'indisponivel' | 'whatsapp' | 'nome' | 'cpf' | 'nascimento' | 'horario' | 'generico'; mensagem: string }

export async function registrarCadastro(
  slug: string,
  f: Formulario,
  perguntas: Pergunta[],
): Promise<ResultadoEnvio> {
  const { error } = await supabase.rpc('bemaviv_registrar_cadastro_publico', {
    p_slug: slug,
    p_contato: montarContato(f),
    p_respostas: montarRespostas(perguntas, f.respostas),
  })
  if (!error) return { ok: true }

  const m = error.message ?? ''
  if (m.includes('cadastro_duplicado')) {
    return { ok: false, codigo: 'duplicado', mensagem: 'Este WhatsApp já está cadastrado neste evento.' }
  }
  if (m.includes('evento_indisponivel') || m.includes('evento_nao_encontrado')) {
    return { ok: false, codigo: 'indisponivel', mensagem: 'Este evento não está mais recebendo cadastros.' }
  }
  if (m.includes('horario_indisponivel')) {
    return { ok: false, codigo: 'horario', mensagem: 'Este horário acabou de ser ocupado ou não está mais disponível. Escolha outro horário na pesquisa.' }
  }
  if (m.includes('whatsapp_invalido')) {
    return { ok: false, codigo: 'whatsapp', mensagem: 'O WhatsApp informado não é válido. Confira o número.' }
  }
  if (m.includes('cpf_invalido')) {
    return { ok: false, codigo: 'cpf', mensagem: 'O CPF informado não é válido. Confira os números.' }
  }
  if (m.includes('nascimento_obrigatorio') || m.includes('nascimento_invalido')) {
    return { ok: false, codigo: 'nascimento', mensagem: 'Confira a data de nascimento.' }
  }
  if (m.includes('nome_invalido')) {
    return { ok: false, codigo: 'nome', mensagem: 'Confira o nome informado.' }
  }
  return {
    ok: false,
    codigo: 'generico',
    mensagem: 'Não foi possível enviar agora. Confira sua conexão e tente de novo. Seus dados continuam na tela.',
  }
}

/* ---------- Agenda ---------- */

export type RegrasAgenda = { dias_max: number }
let regrasEmCache: Promise<RegrasAgenda> | null = null

/** Regras da agenda (vêm do banco; se falhar, usa o prazo padrão de 30 dias). */
export function obterRegrasAgenda(): Promise<RegrasAgenda> {
  regrasEmCache ??= Promise.resolve(supabase.rpc('bemaviv_regras_agenda'))
    .then(({ data }) => ({ dias_max: Number((data as { dias_max?: number } | null)?.dias_max) || 30 }))
    .catch(() => ({ dias_max: 30 }))
  return regrasEmCache
}

/** Horários livres (HH:MM) do dia para o responsável pelo evento. `null` = não deu para consultar. */
export async function obterHorariosDisponiveis(slug: string, data: string): Promise<string[] | null> {
  const { data: horarios, error } = await supabase.rpc('bemaviv_horarios_disponiveis', { p_slug: slug, p_data: data })
  if (error || !Array.isArray(horarios)) return null
  return horarios as string[]
}

/** Data de hoje em Brasília (AAAA-MM-DD), mais `dias` dias. */
export function dataEmBrasilia(dias = 0): string {
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())
  const d = new Date(`${hoje}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

/* ---------- CEP (ViaCEP) ---------- */

export type EnderecoCep = { logradouro: string; bairro: string; cidade: string; uf: string }
export type ResultadoCep =
  | { ok: true; endereco: EnderecoCep }
  | { ok: false; motivo: 'nao_encontrado' | 'falha' }

export async function buscarCep(cep: string, sinal?: AbortSignal): Promise<ResultadoCep> {
  try {
    const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: sinal })
    if (resposta.status === 400) return { ok: false, motivo: 'nao_encontrado' }
    if (!resposta.ok) return { ok: false, motivo: 'falha' }
    const d = (await resposta.json()) as { erro?: boolean | string; logradouro?: string; bairro?: string; localidade?: string; uf?: string }
    if (d.erro) return { ok: false, motivo: 'nao_encontrado' }
    return {
      ok: true,
      endereco: {
        logradouro: (d.logradouro ?? '').toLocaleUpperCase('pt-BR'),
        bairro: (d.bairro ?? '').toLocaleUpperCase('pt-BR'),
        cidade: (d.localidade ?? '').toLocaleUpperCase('pt-BR'),
        uf: (d.uf ?? '').toUpperCase(),
      },
    }
  } catch {
    return { ok: false, motivo: 'falha' }
  }
}

/* ---------- Localização (GPS do aparelho) ---------- */

export type ErroPosicao = 'negada' | 'indisponivel' | 'tempo' | 'sem_suporte'

export function obterPosicao(): Promise<Posicao> {
  return new Promise((resolver, rejeitar: (motivo: ErroPosicao) => void) => {
    if (!('geolocation' in navigator)) {
      rejeitar('sem_suporte')
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolver({
          latitude: Number(coords.latitude.toFixed(6)),
          longitude: Number(coords.longitude.toFixed(6)),
          precisao: coords.accuracy,
        }),
      (erro) => rejeitar(erro.code === 1 ? 'negada' : erro.code === 3 ? 'tempo' : 'indisponivel'),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    )
  })
}
