import { createContext } from 'react'

export type TomAviso = 'sucesso' | 'erro' | 'info'

export type OpcoesConfirmar = {
  titulo: string
  mensagem?: string
  /** Texto do botão de confirmar (padrão: "Confirmar") */
  confirmar?: string
  /** Botão vermelho, para ações que tiram acesso ou pausam algo */
  perigo?: boolean
}

export type FeedbackValue = {
  /** Mensagem curta que some sozinha */
  avisar: (texto: string, tom?: TomAviso) => void
  /** Caixa de confirmação; resolve true se a pessoa confirmar */
  confirmar: (opcoes: OpcoesConfirmar) => Promise<boolean>
}

export const FeedbackContext = createContext<FeedbackValue | null>(null)
