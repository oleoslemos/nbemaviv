import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { CalendarClock, CalendarX, MapPin, SearchX } from 'lucide-react'
import Marca from '@/components/Marca'
import { Aviso, Esqueleto } from '@/components/ui'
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
  nao_iniciado: 'O cadastro deste evento ainda não começou. Volte mais tarde.',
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
    supabase.rpc('bemaviv_obter_evento_publico', { p_slug: slug }).then(({ data, error }) => {
      if (error) setErro('Não foi possível carregar o evento. Tente novamente em instantes.')
      else setDados(data as EventoPublicoDados)
    })
  }, [slug])

  const Icone = !dados?.encontrado ? SearchX : dados.situacao === 'nao_iniciado' ? CalendarClock : CalendarX

  return (
    <div className="min-h-dvh">
      <header className="bg-gradient-to-br from-marca-600 to-marca-900 px-5 pb-16 pt-8 text-white">
        <div className="mx-auto max-w-md">
          <Marca claro />
        </div>
      </header>

      <main className="mx-auto -mt-8 max-w-md px-4 pb-12">
        <div className="cartao animate-surgir p-6">
          {erro && <Aviso tom="erro">{erro}</Aviso>}

          {!erro && !dados && (
            <div className="flex flex-col gap-3" role="status" aria-label="Carregando">
              <Esqueleto className="h-7 w-2/3" />
              <Esqueleto className="h-4 w-1/2" />
              <Esqueleto className="h-20" />
            </div>
          )}

          {dados && !dados.encontrado && (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <Icone className="size-10 text-tinta-400" aria-hidden />
              <h1 className="text-xl font-bold">Evento não encontrado</h1>
              <p className="text-sm text-tinta-600">Confira o QR code ou o link que você recebeu.</p>
            </div>
          )}

          {dados?.encontrado && !dados.aberto && (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <Icone className="size-10 text-tinta-400" aria-hidden />
              <h1 className="text-xl font-bold">{dados.nome}</h1>
              <p className="text-sm text-tinta-600">{MENSAGENS[dados.situacao ?? ''] ?? 'Cadastro indisponível.'}</p>
            </div>
          )}

          {dados?.encontrado && dados.aberto && (
            <div className="flex flex-col gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight">{dados.nome}</h1>
              {dados.local && (
                <p className="flex items-center gap-2 text-sm text-tinta-600">
                  <MapPin className="size-4" aria-hidden /> {dados.local}
                </p>
              )}
              {dados.descricao && <p className="text-tinta-700">{dados.descricao}</p>}
              <Aviso tom="sucesso">Evento aberto. O formulário de cadastro entra na próxima etapa.</Aviso>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
