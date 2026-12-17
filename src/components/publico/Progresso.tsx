type Props = {
  /** Nomes dos passos, sem o início */
  rotulos: string[]
  /** Posição atual, começando em 1 */
  atual: number
}

export default function Progresso({ rotulos, atual }: Props) {
  return (
    <nav aria-label="Progresso do cadastro">
      <p className="text-sm font-bold text-white">
        Passo {atual} de {rotulos.length}
        <span className="font-semibold text-marca-100"> · {rotulos[atual - 1]}</span>
      </p>
      <div
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={rotulos.length}
        aria-valuenow={atual}
        aria-label={`Passo ${atual} de ${rotulos.length}`}
        className="mt-2 flex gap-1.5"
      >
        {rotulos.map((rotulo, i) => (
          <span
            key={rotulo}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
              i < atual ? 'bg-verde-400' : 'bg-white/25'
            }`}
          />
        ))}
      </div>
    </nav>
  )
}
