type Props = {
  /** Para fundo azul escuro: a logo vai dentro de uma placa branca */
  claro?: boolean
  /** Só as folhas, sem o nome */
  simbolo?: boolean
  /** Logo completa, com "Saúde e Longevidade" (use em tamanhos maiores) */
  completa?: boolean
  /** Altura da imagem, em classe do Tailwind (padrão h-10) */
  altura?: string
  className?: string
}

/** Folhas da marca (fundo transparente). */
export function Simbolo({ className = 'size-10' }: { className?: string }) {
  return <img src="/icone-folhas.png" alt="" aria-hidden width={256} height={256} className={`object-contain ${className}`} />
}

/** Logo oficial da Bem Aviv. */
export default function Marca({ claro, simbolo, completa, altura = 'h-10', className = '' }: Props) {
  const imagem = simbolo ? (
    <img src="/icone-folhas.png" alt="Bem Aviv" width={256} height={256} className={`${altura} w-auto`} />
  ) : (
    <img
      src={completa ? '/logo.png' : '/logo-simples.png'}
      alt={completa ? 'Bem Aviv — Saúde e Longevidade' : 'Bem Aviv'}
      width={completa ? 1000 : 800}
      height={completa ? 535 : 342}
      // O fundo branco da imagem some sobre fundos claros coloridos.
      className={`${altura} w-auto ${claro ? '' : 'mix-blend-multiply'}`}
    />
  )

  if (claro) {
    return (
      <span className={`inline-flex w-fit rounded-2xl bg-white px-4 py-2.5 shadow-sm ring-1 ring-white/50 ${className}`}>
        {imagem}
      </span>
    )
  }
  return <span className={`inline-flex w-fit ${className}`}>{imagem}</span>
}
