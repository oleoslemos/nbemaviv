import { SITUACAO, type SituacaoEvento } from '@/lib/eventos'

export default function StatusEvento({ situacao }: { situacao: SituacaoEvento }) {
  const { rotulo, classe } = SITUACAO[situacao]
  return <span className={`rounded px-2 py-0.5 text-xs font-medium ${classe}`}>{rotulo}</span>
}
