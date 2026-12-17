export type Papel = 'administrador' | 'distribuidor' | 'representante'

export type Perfil = {
  id: string
  nome: string
  email: string | null
  usuario: string | null
  whatsapp: string | null
  papel: Papel
  ativo: boolean
  criado_em: string
}

export const COLUNAS_PERFIL = 'id, nome, email, usuario, whatsapp, papel, ativo, criado_em'

export const ROTULO_PAPEL: Record<Papel, string> = {
  administrador: 'Administrador',
  distribuidor: 'Distribuidor',
  representante: 'Representante',
}

/** Resultado de uma chamada ao servidor: ou vêm os dados, ou uma mensagem de erro. */
export type Resposta<T> = { dados: T; erro: null } | { dados: null; erro: string }

export const ehAdmin = (perfil: Perfil | null | undefined): boolean => perfil?.papel === 'administrador'

/** Administrador e distribuidor criam eventos. */
export const podeCriarEventos = (perfil: Perfil | null | undefined): boolean =>
  perfil?.papel === 'administrador' || perfil?.papel === 'distribuidor'

export const DESCRICAO_PAPEL: Record<Papel, string> = {
  administrador: 'Gerencia usuários e todos os eventos.',
  distribuidor: 'Cria e gerencia os próprios eventos.',
  representante: 'Consulta eventos e QR codes.',
}
