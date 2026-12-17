import { supabase } from '@/lib/supabase'
import type { Resposta } from '@/types'

export type SituacaoEvento = 'aberto' | 'inativo' | 'nao_iniciado' | 'encerrado' | 'lotado'

export type Evento = {
  id: string
  nome: string
  slug: string
  descricao: string | null
  local: string | null
  pesquisa_id: string
  pesquisa_nome: string
  valido_de: string
  valido_ate: string
  ativo: boolean
  limite_cadastros: number | null
  total_cadastros: number
  situacao: SituacaoEvento
}

export type Pesquisa = { id: string; nome: string }

/** Dados do formulário. As datas já vêm em ISO. */
export type DadosEvento = {
  nome: string
  descricao: string
  local: string
  pesquisa_id: string
  valido_de: string
  valido_ate: string
  limite_cadastros: number | null
}

export const SITUACAO: Record<SituacaoEvento, { rotulo: string; classe: string }> = {
  aberto: { rotulo: 'Aberto', classe: 'bg-emerald-100 text-emerald-800' },
  lotado: { rotulo: 'Lotado', classe: 'bg-amber-100 text-amber-800' },
  nao_iniciado: { rotulo: 'Ainda não começou', classe: 'bg-sky-100 text-sky-800' },
  encerrado: { rotulo: 'Encerrado', classe: 'bg-slate-200 text-slate-700' },
  inativo: { rotulo: 'Pausado', classe: 'bg-slate-200 text-slate-700' },
}

/** Endereço que o QR code abre. Usa VITE_APP_URL quando definida; senão, o endereço atual. */
export function urlPublica(slug: string): string {
  const base = ((import.meta.env.VITE_APP_URL as string | undefined) ?? '').replace(/\/$/, '')
  return `${base || window.location.origin}/e/${slug}`
}

/** Ex.: "Feira da Saúde 2027" vira "feira-da-saude-2027-k3x9" (o sufixo evita repetição e adivinhação). */
export function gerarSlug(nome: string): string {
  const base = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '')
  const sufixo = Array.from(crypto.getRandomValues(new Uint8Array(4)), (n) => (n % 36).toString(36)).join('')
  return `${base || 'evento'}-${sufixo}`
}

function traduzirErro(erro: { code?: string }): string {
  if (erro.code === '42501') return 'Só administradores podem alterar eventos.'
  if (erro.code === '23514') return 'Confira as datas e o limite de cadastros.'
  return 'Não foi possível concluir. Tente novamente.'
}

const paraBanco = (d: DadosEvento) => ({
  nome: d.nome.trim(),
  descricao: d.descricao.trim() || null,
  local: d.local.trim() || null,
  valido_de: d.valido_de,
  valido_ate: d.valido_ate,
  limite_cadastros: d.limite_cadastros,
})

export async function listarEventos(): Promise<Resposta<Evento[]>> {
  const { data, error } = await supabase.rpc('bemaviv_listar_eventos')
  if (error) return { dados: null, erro: 'Não foi possível carregar os eventos.' }
  const eventos = (data as Evento[]).map((e) => ({ ...e, total_cadastros: Number(e.total_cadastros) }))
  return { dados: eventos, erro: null }
}

export async function listarPesquisasAtivas(): Promise<Resposta<Pesquisa[]>> {
  const { data, error } = await supabase
    .from('bemaviv_pesquisas')
    .select('id, nome')
    .eq('ativa', true)
    .order('nome')
  if (error) return { dados: null, erro: 'Não foi possível carregar as pesquisas.' }
  return { dados: data as Pesquisa[], erro: null }
}

export async function criarEvento(dados: DadosEvento, criadoPor: string): Promise<Resposta<{ id: string }>> {
  for (let tentativa = 0; tentativa < 4; tentativa++) {
    const { data, error } = await supabase
      .from('bemaviv_eventos')
      .insert({ ...paraBanco(dados), pesquisa_id: dados.pesquisa_id, slug: gerarSlug(dados.nome), criado_por: criadoPor })
      .select('id')
      .single()
    if (!error) return { dados: { id: data.id as string }, erro: null }
    // 23505 = endereço (slug) repetido: gera outro e tenta de novo.
    if (error.code !== '23505') return { dados: null, erro: traduzirErro(error) }
  }
  return { dados: null, erro: 'Não foi possível gerar o endereço do evento. Tente novamente.' }
}

/** Com `trocarPesquisa` falso a pesquisa do evento não é alterada. */
export async function atualizarEvento(
  id: string,
  dados: DadosEvento,
  trocarPesquisa: boolean,
): Promise<Resposta<null>> {
  const campos = trocarPesquisa ? { ...paraBanco(dados), pesquisa_id: dados.pesquisa_id } : paraBanco(dados)
  const { error } = await supabase.from('bemaviv_eventos').update(campos).eq('id', id)
  return error ? { dados: null, erro: traduzirErro(error) } : { dados: null, erro: null }
}

export async function definirEventoAtivo(id: string, ativo: boolean): Promise<Resposta<null>> {
  const { error } = await supabase.from('bemaviv_eventos').update({ ativo }).eq('id', id)
  return error ? { dados: null, erro: traduzirErro(error) } : { dados: null, erro: null }
}
