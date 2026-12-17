import { Simbolo } from '@/components/Marca'

export default function Carregando() {
  return (
    <main role="status" aria-label="Carregando" className="grid min-h-dvh place-items-center bg-fundo">
      <Simbolo className="size-14 animate-pulse" />
    </main>
  )
}
