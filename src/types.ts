export type Papel = 'administrador' | 'distribuidor' | 'representante'

export type Perfil = {
  id: string
  nome: string
  email: string | null
  papel: Papel
  ativo: boolean
  criado_em: string
}

export const ROTULO_PAPEL: Record<Papel, string> = {
  administrador: 'Administrador',
  distribuidor: 'Distribuidor',
  representante: 'Representante',
}
