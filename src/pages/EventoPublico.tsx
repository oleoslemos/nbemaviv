import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '@/lib/supabase'

type EventoPublicoDados = {
  encontrado: boolean
  aberto?: boolean
  situacao?: string
  nome?: string
  descricao?: string
  local?: string
}

const MENSAGENS: Record<string, string> = {
  inativo: 'Este evento não está mais recebendo cadastros.',
  nao_iniciado: 'O cadastro deste evento ainda não começou.',
  encerrado: 'O prazo de cadastro deste evento terminou.',
  lotado: 'As vagas de cadastro deste evento acabaram.',
}

// Página de teste da ligação com o banco. O formulário completo vem na próxima etapa.
export default function EventoPublico() {
  const { slug } = useParams()
  const [dados, setDados] = useState<EventoPublicoDados | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    if (!slug) return
    supabase
      .rpc('bemaviv_obter_evento_publico', { p_slug: slug })
      .then(({ data, error }) => {
        if (error) setErro(error.message)
        else setDados(data as EventoPublicoDados)
      })
  }, [slug])

  if (erro) return <main className="p-6 text-red-700">Erro: {erro}</main>
  if (!dados) return <main className="p-6 text-slate-600">Carregando…</main>
  if (!dados.encontrado) return <main className="p-6">Evento não encontrado.</main>
  if (!dados.aberto) {
    return (
      <main className="mx-auto max-w-md p-6">
        <h1 className="text-xl font-semibold">{dados.nome}</h1>
        <p className="mt-2 text-slate-600">
          {MENSAGENS[dados.situacao ?? ''] ?? 'Cadastro indisponível.'}
        </p>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-xl font-semibold">{dados.nome}</h1>
      {dados.local && <p className="text-slate-600">{dados.local}</p>}
      {dados.descricao && <p className="mt-2">{dados.descricao}</p>}
      <p className="mt-4 rounded bg-emerald-50 p-3 text-emerald-800">
        Evento aberto. O formulário de cadastro entra na próxima etapa.
      </p>
    </main>
  )
}
