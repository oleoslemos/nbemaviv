import { Folhas } from '@/components/Marca'

export default function Carregando() {
  return (
    <main role="status" aria-label="Carregando" className="grid min-h-dvh place-items-center bg-fundo">
      <Folhas className="size-14 animate-pulse" />
    </main>
  )
}
