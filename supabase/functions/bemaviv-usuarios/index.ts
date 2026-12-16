// Edge Function "bemaviv-usuarios"
//
// Ações:
//   entrar    (público)        login por nome de usuário, sem expor o e-mail de ninguém
//   criar     (administrador)  cria o usuário já liberado e devolve o link para criar a senha
//   novo_link (administrador)  gera outro link para um usuário existente (link vencido, esqueceu a senha)
//
// A chave service_role só existe aqui, no servidor. Nunca vai para o navegador.
import { createClient } from 'npm:@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const PAPEIS = ['administrador', 'distribuidor', 'representante']
// Quem não tem e-mail recebe um endereço interno só para existir no Supabase Auth.
const DOMINIO_INTERNO = '@sem-email.bemaviv.app'
const SITE = (Deno.env.get('APP_URL') ?? 'https://nbemaviv.vercel.app').replace(/\/$/, '')

type Cliente = ReturnType<typeof createClient>

function responder(corpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
}

/** Aceita (48) 99999-0000 ou 5548999990000; devolve só dígitos com DDI 55, ou null. */
function normalizarWhatsapp(valor: unknown): string | null {
  const digitos = String(valor ?? '').replace(/\D/g, '')
  const comPais = digitos.length === 10 || digitos.length === 11 ? `55${digitos}` : digitos
  return /^55\d{10,11}$/.test(comPais) ? comPais : null
}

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
  if (error || !data.session) return invalido()

  return responder({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  })
}

async function criar(admin: Cliente, corpo: Record<string, unknown>): Promise<Response> {
  const nome = String(corpo.nome ?? '').trim()
  const usuario = String(corpo.usuario ?? '').trim().toLowerCase()
  const emailInformado = String(corpo.email ?? '').trim().toLowerCase()
  const whatsapp = normalizarWhatsapp(corpo.whatsapp)
  const papel = String(corpo.papel ?? '')

  if (nome.length < 2 || nome.length > 80) return responder({ erro: 'nome_invalido' }, 400)
  if (!/^[a-z0-9._-]{3,30}$/.test(usuario)) return responder({ erro: 'usuario_invalido' }, 400)
  if (emailInformado && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInformado)) {
    return responder({ erro: 'email_invalido' }, 400)
  }
  if (!whatsapp) return responder({ erro: 'whatsapp_invalido' }, 400)
  if (!PAPEIS.includes(papel)) return responder({ erro: 'papel_invalido' }, 400)

  const { data: existente } = await admin
    .from('bemaviv_perfis')
    .select('id')
    .eq('usuario', usuario)
    .maybeSingle()
  if (existente) return responder({ erro: 'usuario_em_uso' }, 409)

  const emailLogin = emailInformado || `${usuario}${DOMINIO_INTERNO}`

  // Senha aleatória que ninguém conhece: a pessoa define a dela pelo link.
  const { data: criado, error: erroCriar } = await admin.auth.admin.createUser({
    email: emailLogin,
    password: crypto.randomUUID() + crypto.randomUUID(),
    email_confirm: true,
    user_metadata: { nome },
  })
  if (erroCriar || !criado.user) {
    const jaExiste = /already|registered|exists/i.test(erroCriar?.message ?? '')
    return responder({ erro: jaExiste ? 'email_em_uso' : 'falha_criar' }, jaExiste ? 409 : 500)
  }

  // O gatilho do banco já criou o perfil (inativo); aqui ele é completado e liberado.
  const { error: erroPerfil } = await admin
    .from('bemaviv_perfis')
    .update({ nome, usuario, whatsapp, papel, ativo: true, email: emailInformado || null })
    .eq('id', criado.user.id)
  if (erroPerfil) {
    await admin.auth.admin.deleteUser(criado.user.id)
    return responder({ erro: 'falha_criar' }, 500)
  }

  const link = await gerarLink(admin, emailLogin)
  if (!link) return responder({ erro: 'falha_link' }, 500)

  return responder({ id: criado.user.id, nome, usuario, whatsapp, link })
}

async function novoLink(admin: Cliente, corpo: Record<string, unknown>): Promise<Response> {
  const id = String(corpo.id ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(id)) return responder({ erro: 'usuario_nao_encontrado' }, 404)

  const [{ data: perfil }, { data: dono }] = await Promise.all([
    admin.from('bemaviv_perfis').select('nome, usuario, whatsapp').eq('id', id).maybeSingle(),
    admin.auth.admin.getUserById(id),
  ])
  const email = dono?.user?.email
  if (!perfil || !email) return responder({ erro: 'usuario_nao_encontrado' }, 404)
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

  if (corpo.acao === 'criar') return criar(admin, corpo)
  if (corpo.acao === 'novo_link') return novoLink(admin, corpo)
  return responder({ erro: 'acao_invalida' }, 400)
})
