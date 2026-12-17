import type { ReactNode } from 'react'
import Marca from '@/components/Marca'

/** Moldura das páginas que a pessoa vê ao abrir o QR code: pensada primeiro para o celular. */
export default function TelaPublica({ topo, children }: { topo?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="bg-gradient-to-br from-marca-600 to-marca-900 px-5 pb-16 pt-6 text-white">
        <div className="mx-auto max-w-xl">
          <Marca claro completa altura="h-16" />
          {topo && <div className="mt-5">{topo}</div>}
        </div>
      </header>

      {/* pb-32: espaço para a barra de botões fixa no celular */}
      <main className="mx-auto -mt-9 max-w-xl px-4 pb-32 sm:pb-14">{children}</main>

      <footer className="px-4 pb-8 text-center text-xs text-tinta-500 print:hidden">
        Bem Aviv · Distribuidor autorizado EKO&apos;7
      </footer>
    </div>
  )
}
