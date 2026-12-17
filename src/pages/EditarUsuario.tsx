import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import FormularioUsuario from '@/components/FormularioUsuario'
import { Aviso, CabecalhoPagina, Esqueleto } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useFeedback } from '@/hooks/useFeedback'
import { mascararWhatsapp } from '@/lib/formatos'
import { supabase } from '@/lib/supabase'
import { editarUsuario, type DadosUsuario } from '@/lib/usuarios'
import { COLUNAS_PERFIL, type Perfil } from '@/types'

const VOLTAR = { para: '/usuarios', rotulo: 'Usuários' }

export default function EditarUsuario() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { avisar } = useFeedback()
  const { perfil: eu, recarregarPerfil } = useAuth()
  // undefined = carregando; null = não encontrado
  const [alvo, setAlvo] = useState<Perfil | null | undefined>(undefined)

  useEffect(() => {
    if (!id) return
    supabase
      .from('bemaviv_perfis')
      .select(COLUNAS_PERFIL)
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => setAlvo((data as Perfil | null) ?? null))
  }, [id])

  if (alvo === undefined) {
    return (
      <>
        <CabecalhoPagina titulo="Editar usuário" voltar={VOLTAR} />
        <Esqueleto className="h-80 max-w-2xl rounded-2xl" />
      </>
    )
  }
  if (alvo === null) {
    return (
      <>
        <CabecalhoPagina titulo="Usuário não encontrado" voltar={VOLTAR} />
        <Aviso tom="atencao">Este usuário não existe ou foi removido.</Aviso>
      </>
    )
  }

  const editandoAMim = alvo.id === eu?.id
  const inicial: DadosUsuario = {
    nome: alvo.nome,
    usuario: alvo.usuario ?? '',
    email: alvo.email ?? '',
    whatsapp: mascararWhatsapp(alvo.whatsapp ?? ''),
    papel: alvo.papel,
  }

  const salvar = async (dados: DadosUsuario): Promise<string | null> => {
    const resposta = await editarUsuario(alvo.id, dados)
    if (resposta.dados === null) return resposta.erro
    if (editandoAMim) await recarregarPerfil()
    avisar('Alterações salvas.')
    navigate('/usuarios')
    return null
  }

  return (
    <>
      <CabecalhoPagina
        titulo="Editar usuário"
        voltar={VOLTAR}
        descricao="Se o usuário ou o e-mail mudarem, a pessoa passa a entrar com os novos dados. A senha continua a mesma."
      />
      <FormularioUsuario
        inicial={inicial}
        rotuloBotao="Salvar alterações"
        rotuloEnviando="Salvando…"
        papelTravado={editandoAMim}
        onEnviar={salvar}
      />
    </>
  )
}
