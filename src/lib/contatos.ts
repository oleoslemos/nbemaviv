import { supabase } from '@/lib/supabase'
import { somenteDigitos } from '@/lib/formatos'
import type { Perfil, Resposta } from '@/types'

export type StatusContato = 'novo' | 'em_contato' | 'aprovado' | 'sincronizado' | 'descartado'
export type TipoFollowup = 'pesquisa' | 'whatsapp' | 'ligacao' | 'visita' | 'reuniao' | 'outro'
export type ResultadoFollowup = 'sem_resposta' | 'retornar' | 'interessado' | 'agendado' | 'nao_interessado' | 'comprou'

export type ContatoResumo = {
  id: string
  nome: string
  nome_social: string | null
  whatsapp: string
  email: string | null
  bairro: string | null
  cidade: string | null
  origem: 'evento' | 'rua'
  status: StatusContato
  evento_nome: string | null
  responsavel_id: string | null
  responsavel_nome: string | null
  criado_em: string
  total_followups: number
  ultimo_contato_em: string | null
  ultimo_resultado: ResultadoFollowup | null
  proximo_contato: string | null
}

export type Contato = {
  id: string
  nome: string
  nome_social: string | null
  whatsapp: string
  email: string | null
  data_nascimento: string | null
  cep: string | null
  logradouro: string | null
  numero: string | null
  complemento: string | null
  bairro: string | null
  cidade: string | null
  uf: string | null
  ponto_referencia: string | null
  referencia: string | null
  origem: 'evento' | 'rua'
  status: StatusContato
  responsavel_id: string | null
  observacoes: string | null
  criado_em: string
  evento: { nome: string } | null
}

export type Followup = {
  id: string
  contato_id: string
  tipo: TipoFollowup
  resultado: ResultadoFollowup | null
  observacao: string | null
  resposta_id: string | null
  usuario_id: string | null
  realizado_em: string
  proximo_contato: string | null
  usuario: { nome: string } | null
}

export type ItemPesquisa = { pergunta: string; secao: string | null; resposta: string }

export const ROTULO_STATUS: Record<StatusContato, { rotulo: string; classe: string }> = {
  novo: { rotulo: 'Novo', classe: 'bg-marca-100 text-marca-800' },
  em_contato: { rotulo: 'Em contato', classe: 'bg-amber-100 text-amber-900' },
  aprovado: { rotulo: 'Aprovado', classe: 'bg-verde-100 text-verde-800' },
  sincronizado: { rotulo: 'Sincronizado', classe: 'bg-verde-100 text-verde-800' },
  descartado: { rotulo: 'Descartado', classe: 'bg-tinta-100 text-tinta-700' },
}

export const ROTULO_TIPO: Record<TipoFollowup, string> = {
  pesquisa: 'Pesquisa respondida',
  whatsapp: 'WhatsApp',
  ligacao: 'Ligação',
  visita: 'Visita',
  reuniao: 'Reunião',
  outro: 'Outro',
}

/** Tipos que a pessoa pode registrar (a pesquisa é registrada sozinha). */
export const TIPOS_MANUAIS: TipoFollowup[] = ['whatsapp', 'ligacao', 'visita', 'reuniao', 'outro']

export const ROTULO_RESULTADO: Record<ResultadoFollowup, string> = {
  sem_resposta: 'Sem resposta',
  retornar: 'Pediu para retornar',
  interessado: 'Interessado',
  agendado: 'Agendou visita/reunião',
  nao_interessado: 'Não tem interesse',
  comprou: 'Comprou',
}

/** Pré-venda: enquanto não foi aprovado, o contato pode ser excluído. */
export const statusExcluivel = (s: StatusContato): boolean => s === 'novo' || s === 'em_contato' || s === 'descartado'

/** Administrador exclui qualquer contato; o responsável, os seus que ainda não foram aprovados. */
export function podeExcluirContato(perfil: Perfil | null | undefined, c: { status: StatusContato; responsavel_id: string | null }): boolean {
  if (!perfil) return false
  if (perfil.papel === 'administrador') return true
  return c.responsavel_id === perfil.id && statusExcluivel(c.status)
}

/** Retorno combinado que já passou do fim do dia de hoje. */
export function retornoAtrasado(iso: string | null): boolean {
  return !!iso && new Date(iso).getTime() < Date.now()
}

/** Link para abrir a conversa no WhatsApp (o número é guardado com DDI 55). */
export const linkWhatsapp = (whatsapp: string): string => {
  const d = somenteDigitos(whatsapp)
  return `https://wa.me/${d.startsWith('55') ? d : `55${d}`}`
}

const ERRO_GENERICO = 'Não foi possível concluir. Tente novamente.'

export async function listarContatos(): Promise<Resposta<ContatoResumo[]>> {
  const { data, error } = await supabase.rpc('bemaviv_listar_contatos')
  if (error) return { dados: null, erro: 'Não foi possível carregar os contatos.' }
  const lista = (data as ContatoResumo[]).map((c) => ({ ...c, total_followups: Number(c.total_followups) }))
  return { dados: lista, erro: null }
}

export async function obterContato(id: string): Promise<Resposta<Contato | null>> {
  const { data, error } = await supabase
    .from('bemaviv_contatos')
    .select(
      'id, nome, nome_social, whatsapp, email, data_nascimento, cep, logradouro, numero, complemento, bairro, cidade, uf, ponto_referencia, referencia, origem, status, responsavel_id, observacoes, criado_em, evento:bemaviv_eventos(nome)',
    )
    .eq('id', id)
    .maybeSingle()
  if (error) return { dados: null, erro: 'Não foi possível carregar o contato.' }
  return { dados: (data as unknown as Contato | null) ?? null, erro: null }
}

export async function listarFollowups(contatoId: string): Promise<Resposta<Followup[]>> {
  const { data, error } = await supabase
    .from('bemaviv_followups')
    .select(
      'id, contato_id, tipo, resultado, observacao, resposta_id, usuario_id, realizado_em, proximo_contato, usuario:bemaviv_perfis(nome)',
    )
    .eq('contato_id', contatoId)
    .order('realizado_em', { ascending: true })
    .order('criado_em', { ascending: true })
  if (error) return { dados: null, erro: 'Não foi possível carregar o histórico.' }
  return { dados: data as unknown as Followup[], erro: null }
}

function textoResposta(valor: unknown, tipo: string): string {
  if (Array.isArray(valor)) return valor.join(', ')
  if (typeof valor === 'string' && tipo === 'data_hora') {
    const d = new Date(valor)
    return Number.isNaN(d.getTime()) ? valor : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
  }
  return String(valor ?? '')
}

/** Perguntas e respostas de cada pesquisa respondida pelo contato, por id da resposta. */
export async function listarRespostasDoContato(contatoId: string): Promise<Resposta<Record<string, ItemPesquisa[]>>> {
  const { data: respostas, error } = await supabase
    .from('bemaviv_respostas')
    .select('id, pesquisa_id, respostas')
    .eq('contato_id', contatoId)
  if (error) return { dados: null, erro: 'Não foi possível carregar as respostas da pesquisa.' }
  if (!respostas || respostas.length === 0) return { dados: {}, erro: null }

  const pesquisas = [...new Set(respostas.map((r) => r.pesquisa_id as string))]
  const { data: perguntas, error: erroPerguntas } = await supabase
    .from('bemaviv_pesquisa_perguntas')
    .select('id, pesquisa_id, ordem, secao, texto, tipo')
    .in('pesquisa_id', pesquisas)
    .order('ordem')
  if (erroPerguntas) return { dados: null, erro: 'Não foi possível carregar as respostas da pesquisa.' }

  const saida: Record<string, ItemPesquisa[]> = {}
  for (const r of respostas) {
    const valores = (r.respostas ?? {}) as Record<string, unknown>
    saida[r.id as string] = (perguntas ?? [])
      .filter((p) => p.pesquisa_id === r.pesquisa_id && valores[p.id as string] !== undefined)
      .map((p) => ({
        pergunta: p.texto as string,
        secao: (p.secao as string | null) ?? null,
        resposta: textoResposta(valores[p.id as string], p.tipo as string),
      }))
  }
  return { dados: saida, erro: null }
}

export type DadosFollowup = {
  tipo: TipoFollowup
  resultado: ResultadoFollowup | ''
  observacao: string
  /** Valor do campo datetime-local; vazio quando não há retorno combinado */
  proximo_contato_iso: string | null
}

export async function registrarFollowup(contatoId: string, usuarioId: string, d: DadosFollowup): Promise<Resposta<null>> {
  const { error } = await supabase.from('bemaviv_followups').insert({
    contato_id: contatoId,
    usuario_id: usuarioId,
    tipo: d.tipo,
    resultado: d.resultado || null,
    observacao: d.observacao.trim() || null,
    proximo_contato: d.proximo_contato_iso,
  })
  if (error) return { dados: null, erro: error.code === '42501' ? 'Você não tem permissão para registrar neste contato.' : ERRO_GENERICO }
  return { dados: null, erro: null }
}

export async function mudarStatusContato(id: string, status: StatusContato, aprovadoPor?: string): Promise<Resposta<null>> {
  const campos: Record<string, unknown> =
    status === 'aprovado'
      ? { status, aprovado_por: aprovadoPor ?? null, aprovado_em: new Date().toISOString() }
      : { status, aprovado_por: null, aprovado_em: null }
  // Sem permissão, a RLS não dá erro: simplesmente não altera nenhuma linha.
  const { data, error } = await supabase.from('bemaviv_contatos').update(campos).eq('id', id).select('id')
  if (error) return { dados: null, erro: ERRO_GENERICO }
  if (!data || data.length === 0) return { dados: null, erro: 'Você não tem permissão para alterar este contato.' }
  return { dados: null, erro: null }
}

/** Exclui o contato, o histórico de follow-up e as respostas da pesquisa. */
export async function excluirContato(id: string): Promise<Resposta<null>> {
  const { data, error } = await supabase.from('bemaviv_contatos').delete().eq('id', id).select('id')
  if (error) return { dados: null, erro: ERRO_GENERICO }
  if (!data || data.length === 0) {
    return { dados: null, erro: 'Você não tem permissão para excluir este contato (contatos aprovados só o administrador exclui).' }
  }
  return { dados: null, erro: null }
}

export type DadosNovoContato = {
  nome: string
  whatsapp: string
  email: string
  data_nascimento: string
  bairro: string
  cidade: string
  observacoes: string
}

/** Pré-cadastro feito à mão por quem está logado. */
export async function criarContato(d: DadosNovoContato, responsavelId: string): Promise<Resposta<{ id: string }>> {
  const whatsapp = `55${somenteDigitos(d.whatsapp).replace(/^55(?=\d{10,11}$)/, '')}`

  const { data: existente } = await supabase
    .from('bemaviv_contatos')
    .select('nome')
    .eq('whatsapp', whatsapp)
    .limit(1)
  if (existente && existente.length > 0) {
    return { dados: null, erro: `Já existe um contato com este WhatsApp: ${existente[0].nome as string}.` }
  }

  const { data, error } = await supabase
    .from('bemaviv_contatos')
    .insert({
      origem: 'rua',
      responsavel_id: responsavelId,
      nome: d.nome,
      whatsapp,
      email: d.email || null,
      data_nascimento: d.data_nascimento || null,
      bairro: d.bairro.trim() || null,
      cidade: d.cidade.trim() || null,
      observacoes: d.observacoes.trim() || null,
    })
    .select('id')
    .single()
  if (error) return { dados: null, erro: ERRO_GENERICO }
  return { dados: { id: data.id as string }, erro: null }
}
