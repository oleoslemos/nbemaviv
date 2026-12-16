import { supabase } from '@/lib/supabase'
import type { Papel } from '@/types'

export type Convite = {
  id: string
  nome: string
  usuario: string
  /** Só dígitos, com DDI 55 */
  whatsapp: string
  link: string
}

export type DadosUsuario = {
  nome: string
  usuario: string
  email: string
  /** Pode vir com máscara; o servidor guarda só os dígitos */
  whatsapp: string
  papel: Papel
}

type Resposta<T> = { dados: T; erro: null } | { dados: null; erro: string }

const MENSAGENS: Record<string, string> = {
  nome_invalido: 'Informe o nome (de 2 a 80 letras).',
  usuario_invalido: 'O usuário deve ter de 3 a 30 caracteres: letras minúsculas, números, ponto, hífen ou sublinhado.',
  usuario_em_uso: 'Este nome de usuário já existe. Escolha outro.',
  email_invalido: 'Informe um e-mail válido.',
  email_em_uso: 'Este e-mail já está cadastrado.',
  whatsapp_invalido: 'Informe o WhatsApp com DDD, por exemplo (48) 99999-0000.',
  papel_invalido: 'Escolha um papel válido.',
  sem_whatsapp: 'Este usuário não tem WhatsApp cadastrado, então não dá para montar a mensagem.',
  usuario_nao_encontrado: 'Usuário não encontrado.',
  proprio_papel: 'Você não pode alterar o seu próprio papel.',
  proprio_desativar: 'Você não pode desativar a si mesmo.',
  usuario_desativado: 'Este usuário está desativado. Reative-o antes de gerar um link.',
  acesso_desativado: 'Acesso desativado. Fale com o administrador.',
  falha_criar: 'Não foi possível criar o usuário. Tente novamente.',
  falha_editar: 'Não foi possível salvar a alteração. Tente novamente.',
  sem_permissao: 'Só administradores podem fazer isso.',
  nao_autenticado: 'Sua sessão expirou. Entre novamente.',
  credenciais_invalidas: 'Usuário ou senha incorretos.',
  falha_link: 'O usuário foi criado, mas não foi possível gerar o link. Use "Novo link" na lista de usuários.',
}

async function chamar<T>(corpo: Record<string, unknown>): Promise<Resposta<T>> {
  const { data, error } = await supabase.functions.invoke('bemaviv-usuarios', { body: corpo })
  if (!error) return { dados: data as T, erro: null }

  let codigo = ''
  const contexto = (error as { context?: Response }).context
  if (contexto && typeof contexto.json === 'function') {
    try {
      codigo = String((await contexto.json()).erro ?? '')
    } catch {
      // resposta sem corpo legível: cai na mensagem genérica
    }
  }
  return { dados: null, erro: MENSAGENS[codigo] ?? 'Não foi possível concluir. Tente novamente.' }
}

export const criarUsuario = (dados: DadosUsuario) => chamar<Convite>({ acao: 'criar', ...dados })

export const editarUsuario = (id: string, dados: DadosUsuario) =>
  chamar<{ ok: true }>({ acao: 'editar', id, ...dados })

/** Desativar bloqueia o login; reativar libera de novo. */
export const definirAtivo = (id: string, ativo: boolean) =>
  chamar<{ ok: true }>({ acao: 'definir_ativo', id, ativo })

export const gerarNovoLink = (id: string) => chamar<Convite>({ acao: 'novo_link', id })

export const entrarComUsuario = (usuario: string, senha: string) =>
  chamar<{ access_token: string; refresh_token: string }>({ acao: 'entrar', usuario, senha })

/** Abre o WhatsApp da pessoa com a mensagem pronta (o administrador só aperta enviar). */
export function linkWhatsapp(convite: Convite): string {
  const primeiroNome = convite.nome.split(' ')[0]
  const mensagem =
    `Olá, ${primeiroNome}! Você foi cadastrado(a) no sistema da Bem Aviv.\n\n` +
    `Seu usuário: ${convite.usuario}\n\n` +
    `Crie sua senha por este link (uso único, vence em breve):\n${convite.link}`
  return `https://wa.me/${convite.whatsapp}?text=${encodeURIComponent(mensagem)}`
}
