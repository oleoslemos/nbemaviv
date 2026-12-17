/** Logo oficial completo (public/logo-bem-aviv.png). A altura define o tamanho; a largura acompanha. */
export default function Marca({ className = 'h-12' }: { className?: string }) {
  return <img src="/logo-bem-aviv.png" alt="Bem Aviv, Saúde e Longevidade" className={`w-auto select-none ${className}`} draggable={false} />
}

/** Só as folhas do logo, para detalhes decorativos e carregamento. */
export function Folhas({ className = 'size-12' }: { className?: string }) {
  return <img src="/folhas.png" alt="" aria-hidden className={`select-none object-contain ${className}`} draggable={false} />
}
