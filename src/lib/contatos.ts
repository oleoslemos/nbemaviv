import { supabase } from '@/lib/supabase'
import { somenteDigitos } from '@/lib/formatos'
import type { Perfil, Resposta } from '@/types'

/* ------------------------------ Etapas do pré-cadastro ------------------------------ */

export type StatusContato =
  | 'novo'
  | 'em_contato'
  | 'agendado'
  | 'apresentacao_feita'
  | 'cliente_colchao'
  | 'cliente_acessorios'
  | 'conscientizacao'
  | 'descartado'

export const STATUS: Record<StatusContato, { rotulo: string; curto: string; classe: string }> = {
  novo: { rotulo: 'Novo', curto: 'Novos', classe: 'bg-marca-100 text-marca-800' },
  em_contato: { rotulo: 'Em contato', curto: 'Em contato', classe: 'bg-amber-100 text-amber-900' },
  agendado: { rotulo: 'Agendado', curto: 'Agendados', classe: 'bg-sky-100 text-sky-900' },
  apresentacao_feita: { rotulo: 'Apresentação feita', curto: 'Apresentados', classe: 'bg-violet-100 text-violet-900' },
  cliente_colchao: { rotulo: 'Cliente de colchão', curto: 'Colchão', classe: 'bg-verde-100 text-verde-800' },
  cliente_acessorios: { rotulo: 'Cliente de acessórios', curto: 'Acessórios', classe: 'bg-verde-100 text-verde-800' },
  conscientizacao: { rotulo: 'Em conscientização', curto: 'Conscientização', classe: 'bg-teal-100 text-teal-900' },
  descartado: { rotulo: 'Sem interesse', curto: 'Descartados', classe: 'bg-tinta-100 text-tinta-700' },
}

/** Ordem em que as etapas aparecem nas telas. */
export const ORDEM_STATUS = Object.keys(STATUS) as StatusContato[]

/** Etapas que a pessoa pode escolher ao registrar um contato. */
export const ETAPAS_ESCOLHA: StatusContato[] = ORDEM_STATUS

/** Ainda em andamento (precisa de follow-up). */
export const EM_ANDAMENTO: StatusContato[] = ['novo', 'em_contato', 'agendado', 'apresentacao_feita', 'conscientizacao']

export type TipoContato = 'whatsapp' | 'ligacao' | 'visita' | 'apresentacao' | 'outro'

export const TIPO_CONTATO: Record<TipoContato | 'agendamento' | 'status' | 'sistema', string> = {
  whatsapp: 'WhatsApp',
  ligacao: 'Ligação',
  visita: 'Visita',
  apresentacao: 'Apresentação',
  outro: 'Outro contato',
  agendamento: 'Agendamento',
  status: 'Etapa',
  sistema: 'Cadastro',
}

/* --------------------------------------- Tipos --------------------------------------- */

export type ContatoLista = {
  id: string
  nome: string
  nome_social: string | null
  whatsapp: string
  bairro: string | null
  cidade: string | null
  status: StatusContato
  origem: 'evento' | 'rua'
  evento_id: string | null
  evento_nome: string | null
  responsavel_id: string | null
  responsavel_nome: string | null
  agendado_para: string | null
  proximo_contato_em: string | null
  ultimo_contato_em: string | null
  criado_em: string
  pode_editar: boolean
}

export type ContatoDetalhe = ContatoLista & {
  email: string | null
  cpf: string | null
  data_nascimento: string | null
  cep: string | null
  logradouro: string | null
  numero: string | null
  complemento: string | null
  uf: string | null
  ponto_referencia: string | null
  referencia: string | null
  observacoes: string | null
}

export type RespostaPesquisa = { secao: string | null; texto: string; tipo: string; valor: string | string[] | number | null }

export type Historico = {
  id: string
  tipo: keyof typeof TIPO_CONTATO
  anotacao: string | null
  status_anterior: StatusContato | null
  status_novo: StatusContato | null
  proximo_contato_em: string | null
  feito_por_nome: string | null
  criado_em: string
}

export type DetalheCompleto = { contato: ContatoDetalhe; respostas: RespostaPesquisa[]; historico: Historico[] }

/* -------------------------------------- Chamadas -------------------------------------- */

export async function listarContatos(): Promise<Resposta<ContatoLista[]>> {
  const { data, error } = await supabase.rpc('bemaviv_listar_contatos')
  if (error) return { dados: null, erro: 'Não foi possível carregar os pré-cadastros.' }
  return { dados: data as ContatoLista[], erro: null }
}

export async function obterContato(id: string): Promise<Resposta<DetalheCompleto | null>> {
  const { data, error } = await supabase.rpc('bemaviv_obter_contato', { p_id: id })
  if (error) return { dados: null, erro: 'Não foi possível carregar este pré-cadastro.' }
  return { dados: (data as DetalheCompleto | null) ?? null, erro: null }
}

function traduzir(erro: { message?: string }): string {
  const m = erro.message ?? ''
  if (m.includes('cliente_so_admin')) return 'Quem já virou cliente só o administrador exclui.'
  if (m.includes('contato_nao_encontrado')) return 'Este pré-cadastro não existe mais.'
  if (m.includes('sem_permissao')) return 'Só o responsável (ou o administrador) pode alterar este pré-cadastro.'
  if (m.includes('horario_indisponivel')) return 'Este horário não está disponível. Escolha outro.'
  return 'Não foi possível salvar. Tente novamente.'
}

export type NovoAcompanhamento = {
  tipo: TipoContato
  anotacao: string
  novoStatus: StatusContato | null
  /** ISO; nulo limpa o próximo contato. */
  proximoContato: string | null
}

export async function registrarAcompanhamento(contatoId: string, a: NovoAcompanhamento): Promise<Resposta<null>> {
  const { error } = await supabase.rpc('bemaviv_registrar_acompanhamento', {
    p_contato: contatoId,
    p_tipo: a.tipo,
    p_anotacao: a.anotacao,
    p_novo_status: a.novoStatus,
    p_proximo_contato: a.proximoContato,
  })
  return error ? { dados: null, erro: traduzir(error) } : { dados: null, erro: null }
}

export async function horariosDoContato(contatoId: string, data: string): Promise<string[] | null> {
  const { data: lista, error } = await supabase.rpc('bemaviv_horarios_do_contato', { p_contato: contatoId, p_data: data })
  return error || !Array.isArray(lista) ? null : (lista as string[])
}

/** `inicio` em ISO; nulo cancela o agendamento. */
export async function agendarContato(contatoId: string, inicio: string | null): Promise<Resposta<null>> {
  const { error } = await supabase.rpc('bemaviv_agendar_contato', { p_contato: contatoId, p_inicio: inicio })
  return error ? { dados: null, erro: traduzir(error) } : { dados: null, erro: null }
}

/** Quem já virou cliente de colchão ou de acessórios. */
export const ehCliente = (s: StatusContato): boolean => s === 'cliente_colchao' || s === 'cliente_acessorios'

/** Administrador exclui qualquer um; o responsável, só quem ainda não virou cliente. */
export function podeExcluirContato(perfil: Perfil | null | undefined, c: { status: StatusContato; pode_editar: boolean }): boolean {
  if (!perfil || !c.pode_editar) return false
  return perfil.papel === 'administrador' || !ehCliente(c.status)
}

/** Exclui o pré-cadastro, o histórico de acompanhamento e as respostas da pesquisa. */
export async function excluirContato(id: string): Promise<Resposta<null>> {
  const { error } = await supabase.rpc('bemaviv_excluir_contato', { p_id: id })
  return error ? { dados: null, erro: traduzir(error) } : { dados: null, erro: null }
}

/* -------------------------------- WhatsApp com mensagem pronta -------------------------------- */

export type ModeloMensagem = { id: string; rotulo: string; texto: (c: { nome: string; agendado: string | null; distribuidor: string }) => string }

const nomeCurto = (nome: string) => {
  const p = nome.trim().split(/\s+/)[0] ?? ''
  return p.charAt(0).toLocaleUpperCase('pt-BR') + p.slice(1).toLocaleLowerCase('pt-BR')
}

export const MODELOS_MENSAGEM: ModeloMensagem[] = [
  {
    id: 'apresentacao',
    rotulo: 'Primeiro contato',
    texto: ({ nome, distribuidor }) =>
      `Olá, ${nomeCurto(nome)}! Aqui é ${distribuidor}, da Bem Aviv. Recebi o seu cadastro na pesquisa de saúde e bem-estar e queria agradecer. Posso te contar como podemos ajudar com o seu sono e a sua qualidade de vida?`,
  },
  {
    id: 'lembrete',
    rotulo: 'Lembrete do agendamento',
    texto: ({ nome, agendado, distribuidor }) =>
      `Olá, ${nomeCurto(nome)}! Aqui é ${distribuidor}, da Bem Aviv. Passando para confirmar a nossa conversa${agendado ? ` em ${agendado}` : ''}. Continua tudo certo para você?`,
  },
  {
    id: 'pos',
    rotulo: 'Depois da apresentação',
    texto: ({ nome, distribuidor }) =>
      `Olá, ${nomeCurto(nome)}! Aqui é ${distribuidor}, da Bem Aviv. Foi um prazer apresentar as soluções para você. Ficou alguma dúvida? Estou à disposição.`,
  },
]

/** Link do WhatsApp (número brasileiro) com o texto já escrito. */
export function linkWhatsapp(whatsapp: string, texto?: string): string {
  let d = somenteDigitos(whatsapp)
  if (!d.startsWith('55') || d.length <= 11) d = `55${d}`
  return `https://wa.me/${d}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`
}

/* -------------------------------------- Para hoje -------------------------------------- */

export type MotivoHoje = 'novo' | 'agendado_hoje' | 'retorno'

/** Quem precisa de atenção hoje: novos sem contato, agendamentos de hoje e retornos marcados (ou atrasados). */
export function paraContatarHoje(contatos: ContatoLista[], agora = new Date()): { contato: ContatoLista; motivo: MotivoHoje }[] {
  const fimDoDia = new Date(agora)
  fimDoDia.setHours(23, 59, 59, 999)
  const inicioDoDia = new Date(agora)
  inicioDoDia.setHours(0, 0, 0, 0)
  const saida: { contato: ContatoLista; motivo: MotivoHoje; quando: number }[] = []
  for (const c of contatos) {
    if (!c.pode_editar || !EM_ANDAMENTO.includes(c.status)) continue
    const agendado = c.agendado_para ? new Date(c.agendado_para) : null
    const retorno = c.proximo_contato_em ? new Date(c.proximo_contato_em) : null
    if (agendado && c.status === 'agendado' && agendado >= inicioDoDia && agendado <= fimDoDia) {
      saida.push({ contato: c, motivo: 'agendado_hoje', quando: agendado.getTime() })
    } else if (retorno && retorno <= fimDoDia) {
      saida.push({ contato: c, motivo: 'retorno', quando: retorno.getTime() })
    } else if (c.status === 'novo') {
      saida.push({ contato: c, motivo: 'novo', quando: new Date(c.criado_em).getTime() })
    }
  }
  return saida.sort((a, b) => a.quando - b.quando).map(({ contato, motivo }) => ({ contato, motivo }))
}
