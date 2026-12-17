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
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="relative overflow-hidden bg-gradient-to-br from-marca-600 via-marca-700 to-marca-900 px-6 pb-20 pt-10 text-white lg:flex lg:flex-col lg:justify-between lg:p-14">
        <div aria-hidden className="absolute -right-16 -top-16 size-64 rounded-full bg-verde-500/25 blur-2xl" />
        <div aria-hidden className="absolute -bottom-24 -left-10 size-72 rounded-full bg-marca-300/20 blur-3xl" />
        <div aria-hidden className="absolute right-10 top-1/2 hidden size-40 rounded-full border-[28px] border-white/5 lg:block" />

        <Marca claro completa altura="h-20" className="relative" />

        <div className="relative mt-8 lg:mt-0">
          <p className="max-w-md text-2xl font-extrabold leading-tight sm:text-3xl lg:text-5xl lg:leading-[1.1]">
            Pesquisas e eventos que aproximam as pessoas da saúde.
          </p>
          <ul className="mt-8 hidden flex-col gap-3 lg:flex">
            {DESTAQUES.map(({ icone: Icone, texto }) => (
              <li key={texto} className="flex items-center gap-3 text-marca-100">
                <span className="grid size-9 place-items-center rounded-xl bg-white/10">
                  <Icone className="size-5 text-verde-300" aria-hidden />
                </span>
                {texto}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative hidden text-sm text-marca-200 lg:block">Distribuidor autorizado EKO&apos;7</p>
      </div>

      <main className="relative -mt-10 rounded-t-[2rem] bg-fundo px-5 pb-12 pt-8 lg:mt-0 lg:flex lg:items-center lg:justify-center lg:rounded-none lg:p-14">
        <div className="mx-auto w-full max-w-sm animate-entrada">
          <h1 className="text-2xl font-extrabold tracking-tight text-tinta">{titulo}</h1>
          {descricao && <p className="mt-1 text-sm text-tinta-600">{descricao}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </main>
    </div>
  )
}
