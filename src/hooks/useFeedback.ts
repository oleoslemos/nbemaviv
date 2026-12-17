import { useContext } from 'react'
import { FeedbackContext } from '@/contexts/FeedbackContext'

export function useFeedback() {
  const contexto = useContext(FeedbackContext)
  if (!contexto) throw new Error('useFeedback precisa estar dentro de <FeedbackProvider>.')
  return contexto
}
