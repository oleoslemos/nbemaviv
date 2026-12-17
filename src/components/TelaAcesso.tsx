import type { ReactNode } from 'react'
import { CalendarCheck, QrCode, ShieldCheck } from 'lucide-react'
import Marca from '@/components/Marca'

const DESTAQUES = [
  { icone: QrCode, texto: 'QR code por evento, com validade' },
  { icone: CalendarCheck, texto: 'Pesquisa de saúde e bem-estar' },
  { icone: ShieldCheck, texto: 'Dados protegidos pela LGPD' },
]

/** Moldura das telas de acesso (login, criar senha, aguardando liberação). */
export default function TelaAcesso({
  titulo,
  descricao,
  children,
}: {
  titulo: string
  descricao?: string
  children: ReactNode
}) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Lado da marca: claro e discreto */}
      <div className="relative flex flex-col items-center overflow-hidden bg-white px-6 pb-6 pt-8 lg:items-start lg:justify-between lg:border-r lg:border-tinta-200/60 lg:p-12">
        <div aria-hidden className="absolute -right-24 -top-24 size-72 rounded-full bg-marca-100/60 blur-3xl" />
        <div aria-hidden className="absolute -bottom-28 -left-16 size-72 rounded-full bg-verde-100/70 blur-3xl" />

        <Marca className="relative h-20 lg:h-24" />

        <div className="relative hidden max-w-sm lg:block">
          <p className="text-2xl font-semibold leading-snug tracking-tight text-tinta">
            Pesquisas e eventos que aproximam as pessoas da saúde.
          </p>
          <ul className="mt-6 flex flex-col gap-3">
            {DESTAQUES.map(({ icone: Icone, texto }) => (
              <li key={texto} className="flex items-center gap-3 text-sm text-tinta-600">
                <span className="grid size-8 place-items-center rounded-lg bg-verde-100 text-verde-700">
                  <Icone className="size-4" aria-hidden />
                </span>
                {texto}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative hidden text-xs text-tinta-500 lg:block">Distribuidor autorizado EKO&apos;7</p>
      </div>

      <main className="px-5 pb-12 pt-6 lg:flex lg:items-center lg:justify-center lg:p-12">
        <div className="mx-auto w-full max-w-sm animate-entrada">
          <h1 className="text-xl font-semibold tracking-tight text-tinta">{titulo}</h1>
          {descricao && <p className="mt-1 text-sm text-tinta-600">{descricao}</p>}
          <div className="mt-5">{children}</div>
        </div>
      </main>
    </div>
  )
}
