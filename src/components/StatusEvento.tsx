import { SITUACAO, type SituacaoEvento } from '@/lib/eventos'

export default function StatusEvento({ situacao }: { situacao: SituacaoEvento }) {
  const { rotulo, classe } = SITUACAO[situacao]
  return (
    <span className={`selo ${classe}`}>
      {situacao === 'aberto' && <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-verde-600" />}
      {rotulo}
    </span>
  )
}
