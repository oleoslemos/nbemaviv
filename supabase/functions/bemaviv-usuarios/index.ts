// Edge Function "bemaviv-usuarios"
//
// Ações:
//   entrar         (público)        login por nome de usuário, sem expor o e-mail de ninguém
//   criar          (administrador)  cria o usuário já liberado e devolve o link para criar a senha
//   editar         (administrador)  altera nome, usuário, e-mail, WhatsApp e papel
//   definir_ativo  (administrador)  desativa (bloqueia o login) ou reativa
//   novo_link      (administrador)  gera outro link de acesso para um usuário existente
//
// A chave service_role só existe aqui, no servidor. Nunca vai para o navegador.
import { createClient } from 'npm:@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const PAPEIS = ['administrador', 'distribuidor', 'representante']
const SITE = (Deno.env.get('APP_URL') ?? 'https://nbemaviv.vercel.app').replace(/\/$/, '')
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
// Bloqueio de login do Supabase Auth: ~100 anos para desativar, 'none' para reativar.
const BANIR = '876000h'

type Cliente = ReturnType<typeof createClient>
type Dados = { nome: string; usuario: string; email: string; whatsapp: string; papel: string }

function responder(corpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
}

/** Aceita (48) 9 9999-0000 ou 5548999990000; devolve só dígitos com DDI 55, ou null. */
function normalizarWhatsapp(valor: unknown): string | null {
  const digitos = String(valor ?? '').replace(/\D/g, '')
  const comPais = digitos.length === 10 || digitos.length === 11 ? `55${digitos}` : digitos
  return /^55\d{10,11}$/.test(comPais) ? comPais : null
}

/** Valida e padroniza os dados. Devolve os dados ou, se algo estiver errado, o código do erro. */
function validar(corpo: Record<string, unknown>): Dados | string {
  const nome = String(corpo.nome ?? '').trim().replace(/\s+/g, ' ').toLocaleUpperCase('pt-BR')
  const usuario = String(corpo.usuario ?? '').trim().toLowerCase()
  const email = String(corpo.email ?? '').trim().toLowerCase()
  const whatsapp = normalizarWhatsapp(corpo.whatsapp)
  const papel = String(corpo.papel ?? '')

  if (nome.length < 2 || nome.length > 80) return 'nome_invalido'
  if (!/^[a-z0-9._-]{3,30}$/.test(usuario)) return 'usuario_invalido'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'email_invalido'
  if (!whatsapp) return 'whatsapp_invalido'
  if (!PAPEIS.includes(papel)) return 'papel_invalido'
  return { nome, usuario, email, whatsapp, papel }
}

async function usuarioEmUso(admin: Cliente, usuario: string, ignorarId?: string): Promise<boolean> {
  let consulta = admin.from('bemaviv_perfis').select('id').eq('usuario', usuario)
  if (ignorarId) consulta = consulta.neq('id', ignorarId)
  const { data } = await consulta.maybeSingle()
  return Boolean(data)
}

const emailJaExiste = (erro: { message?: string; code?: string } | null) =>
  erro?.code === 'email_exists' || /already|registered|exists/i.test(erro?.message ?? '')

/**
 * Link de uso único para a pessoa criar a senha. Aponta para o próprio app e só é consumido
 * quando a página roda (assim a pré-visualização do WhatsApp não gasta o link).
 */
async function gerarLink(admin: Cliente, email: string): Promise<string | null> {
  const { data, error } = await admin.auth.admin.generateLink({ type: 'recovery', email })
  const hash = data?.properties?.hashed_token
  if (error || !hash) return null
  return `${SITE}/definir-senha?token_hash=${encodeURIComponent(hash)}&type=recovery`
}

async function entrar(admin: Cliente, corpo: Record<string, unknown>): Promise<Response> {
  const usuario = String(corpo.usuario ?? '').trim().toLowerCase()
  const senha = String(corpo.senha ?? '')
  const invalido = () => responder({ erro: 'credenciais_invalidas' }, 401)
  if (!usuario || !senha) return invalido()

  const { data: perfil } = await admin
    .from('bemaviv_perfis')
    .select('id')
    .eq('usuario', usuario)
    .maybeSingle()
  if (!perfil) return invalido()

  const { data: dono } = await admin.auth.admin.getUserById(perfil.id)
  const email = dono?.user?.email
  if (!email) return invalido()

  const anonimo = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await anonimo.auth.signInWithPassword({ email, password: senha })
  if (error && /banned/i.test(error.message)) return responder({ erro: 'acesso_desativado' }, 403)
  if (error || !data.session) return invalido()

  return responder({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  })
}

async function criar(admin: Cliente, corpo: Record<string, unknown>): Promise<Response> {
  const d = validar(corpo)
  if (typeof d === 'string') return responder({ erro: d }, 400)
  if (await usuarioEmUso(admin, d.usuario)) return responder({ erro: 'usuario_em_uso' }, 409)

  // Senha aleatória que ninguém conhece: a pessoa define a dela pelo link.
  const { data: criado, error: erroCriar } = await admin.auth.admin.createUser({
    email: d.email,
    password: crypto.randomUUID() + crypto.randomUUID(),
    email_confirm: true,
    user_metadata: { nome: d.nome },
  })
  if (erroCriar || !criado.user) {
    const jaExiste = emailJaExiste(erroCriar)
    return responder({ erro: jaExiste ? 'email_em_uso' : 'falha_criar' }, jaExiste ? 409 : 500)
  }

  // O gatilho do banco já criou o perfil (inativo); aqui ele é completado e liberado.
  const { error: erroPerfil } = await admin
    .from('bemaviv_perfis')
    .update({ nome: d.nome, usuario: d.usuario, whatsapp: d.whatsapp, papel: d.papel, ativo: true, email: d.email })
    .eq('id', criado.user.id)
  if (erroPerfil) {
    await admin.auth.admin.deleteUser(criado.user.id)
    return responder({ erro: 'falha_criar' }, 500)
  }

  const link = await gerarLink(admin, d.email)
  if (!link) return responder({ erro: 'falha_link' }, 500)

  return responder({ id: criado.user.id, nome: d.nome, usuario: d.usuario, whatsapp: d.whatsapp, link })
}

async function editar(admin: Cliente, corpo: Record<string, unknown>, meuId: string): Promise<Response> {
  const id = String(corpo.id ?? '')
  if (!UUID.test(id)) return responder({ erro: 'usuario_nao_encontrado' }, 404)
  const d = validar(corpo)
  if (typeof d === 'string') return responder({ erro: d }, 400)

  const { data: atual } = await admin.from('bemaviv_perfis').select('papel').eq('id', id).maybeSingle()
  if (!atual) return responder({ erro: 'usuario_nao_encontrado' }, 404)
  if (id === meuId && d.papel !== atual.papel) return responder({ erro: 'proprio_papel' }, 400)
  if (await usuarioEmUso(admin, d.usuario, id)) return responder({ erro: 'usuario_em_uso' }, 409)

  const { error: erroAuth } = await admin.auth.admin.updateUserById(id, {
    email: d.email,
    email_confirm: true,
    user_metadata: { nome: d.nome },
  })
  if (erroAuth) {
    const jaExiste = emailJaExiste(erroAuth)
    return responder({ erro: jaExiste ? 'email_em_uso' : 'falha_editar' }, jaExiste ? 409 : 500)
  }

  const { error: erroPerfil } = await admin
    .from('bemaviv_perfis')
    .update({ nome: d.nome, usuario: d.usuario, whatsapp: d.whatsapp, papel: d.papel, email: d.email })
    .eq('id', id)
  if (erroPerfil) return responder({ erro: 'falha_editar' }, 500)

  return responder({ ok: true })
}

async function definirAtivo(admin: Cliente, corpo: Record<string, unknown>, meuId: string): Promise<Response> {
  const id = String(corpo.id ?? '')
  const ativo = corpo.ativo === true
  if (!UUID.test(id)) return responder({ erro: 'usuario_nao_encontrado' }, 404)
  if (!ativo && id === meuId) return responder({ erro: 'proprio_desativar' }, 400)

  // Bloqueia (ou libera) o login no Auth e marca o perfil.
  const { error: erroAuth } = await admin.auth.admin.updateUserById(id, { ban_duration: ativo ? 'none' : BANIR })
  if (erroAuth) return responder({ erro: 'falha_editar' }, 500)

  const { error: erroPerfil } = await admin.from('bemaviv_perfis').update({ ativo }).eq('id', id)
  if (erroPerfil) return responder({ erro: 'falha_editar' }, 500)

  return responder({ ok: true })
}

async function novoLink(admin: Cliente, corpo: Record<string, unknown>): Promise<Response> {
  const id = String(corpo.id ?? '')
  if (!UUID.test(id)) return responder({ erro: 'usuario_nao_encontrado' }, 404)

  const [{ data: perfil }, { data: dono }] = await Promise.all([
    admin.from('bemaviv_perfis').select('nome, usuario, whatsapp, ativo').eq('id', id).maybeSingle(),
    admin.auth.admin.getUserById(id),
  ])
  const email = dono?.user?.email
  if (!perfil || !email) return responder({ erro: 'usuario_nao_encontrado' }, 404)
  if (!perfil.ativo) return responder({ erro: 'usuario_desativado' }, 400)
  if (!perfil.whatsapp || !perfil.usuario) return responder({ erro: 'sem_whatsapp' }, 400)

  const link = await gerarLink(admin, email)
  if (!link) return responder({ erro: 'falha_link' }, 500)

  return responder({ id, nome: perfil.nome, usuario: perfil.usuario, whatsapp: perfil.whatsapp, link })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return responder({ erro: 'metodo_invalido' }, 405)

  let corpo: Record<string, unknown>
  try {
    corpo = await req.json()
  } catch {
    return responder({ erro: 'corpo_invalido' }, 400)
  }

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  if (corpo.acao === 'entrar') return entrar(admin, corpo)

  // Daqui para baixo: só administrador ativo.
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: quem, error: erroAuth } = await admin.auth.getUser(token)
  if (erroAuth || !quem.user) return responder({ erro: 'nao_autenticado' }, 401)

  const { data: eu } = await admin
    .from('bemaviv_perfis')
    .select('papel, ativo')
    .eq('id', quem.user.id)
    .maybeSingle()
  if (!eu?.ativo || eu.papel !== 'administrador') return responder({ erro: 'sem_permissao' }, 403)

  switch (corpo.acao) {
    case 'criar':
      return criar(admin, corpo)
    case 'editar':
      return editar(admin, corpo, quem.user.id)
    case 'definir_ativo':
      return definirAtivo(admin, corpo, quem.user.id)
    case 'novo_link':
      return novoLink(admin, corpo)
    default:
      return responder({ erro: 'acao_invalida' }, 400)
  }
})
