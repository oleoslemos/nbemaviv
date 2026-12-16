import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import FormularioUsuario from '@/components/FormularioUsuario'
import { useAuth } from '@/hooks/useAuth'
import { mascararWhatsapp } from '@/lib/formatos'
import { supabase } from '@/lib/supabase'
import { editarUsuario, type DadosUsuario } from '@/lib/usuarios'
import { COLUNAS_PERFIL, type Perfil } from '@/types'

export default function EditarUsuario() {
  const { id } = useParams()
  const navigate = useNavigate()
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

  if (alvo === undefined) return <p className="text-slate-500">Carregando…</p>
  if (alvo === null) {
    return (
      <p>
        Usuário não encontrado.{' '}
        <Link to="/usuarios" className="text-teal-800 underline">
          Voltar para a lista
        </Link>
      </p>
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
    navigate('/usuarios')
    return null
  }

  return (
    <section className="flex max-w-lg flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold">Editar usuário</h1>
        <p className="text-sm text-slate-600">
          Se o usuário ou o e-mail mudarem, a pessoa passa a entrar com os novos dados. A senha continua a mesma.
        </p>
      </div>
      <FormularioUsuario
        inicial={inicial}
        rotuloBotao="Salvar alterações"
        rotuloEnviando="Salvando…"
        papelTravado={editandoAMim}
        onEnviar={salvar}
      />
    </section>
  )
}
