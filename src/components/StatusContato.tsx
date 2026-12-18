import { STATUS, type StatusContato } from '@/lib/contatos'

export default function SeloStatus({ status }: { status: StatusContato }) {
  const { rotulo, classe } = STATUS[status]
  return <span className={`selo ${classe}`}>{rotulo}</span>
}
