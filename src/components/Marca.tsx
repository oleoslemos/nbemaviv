type Props = {
  /** Versão para fundo azul escuro */
  claro?: boolean
  /** Só o símbolo, sem o nome */
  simbolo?: boolean
  className?: string
}

/** Símbolo provisório da Bem Aviv. Para usar o logo oficial, troque o <svg> abaixo. */
export function Simbolo({ className = 'size-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="16" fill="#0d5aae" />
      <path
        d="M32 49C20 40.500 14 34 14 26.500c0-5.800 4.400-9.500 9.600-9.500 3.400 0 6.400 1.700 8.400 4.500 2-2.800 5-4.500 8.400-4.500 5.200 0 9.600 3.700 9.600 9.500C50 34 44 40.500 32 49z"
        fill="#fff"
      />
      <circle cx="47" cy="17" r="6" fill="#6caf1d" />
    </svg>
  )
}

export default function Marca({ claro, simbolo, className = '' }: Props) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <span className={claro ? 'rounded-2xl ring-2 ring-white/25' : ''}>
        <Simbolo />
      </span>
      {!simbolo && (
        <span className="flex flex-col leading-tight">
          <span className={`text-lg font-extrabold tracking-tight ${claro ? 'text-white' : 'text-marca-800'}`}>
            Bem Aviv
          </span>
          <span className={`text-xs font-medium ${claro ? 'text-marca-200' : 'text-tinta-600'}`}>
            Saúde e Longevidade
          </span>
        </span>
      )}
    </span>
  )
}
