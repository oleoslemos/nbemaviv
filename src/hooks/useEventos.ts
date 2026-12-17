import { useCallback, useEffect, useState } from 'react'
import { listarEventos, type Evento } from '@/lib/eventos'

/** Carrega a lista de eventos. `eventos` é null enquanto carrega. */
export function useEventos() {
  const [eventos, setEventos] = useState<Evento[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  const recarregar = useCallback(async () => {
    const resposta = await listarEventos()
    if (resposta.dados === null) {
      setErro(resposta.erro)
    } else {
      setErro(null)
      setEventos(resposta.dados)
    }
  }, [])

  useEffect(() => {
    void recarregar()
  }, [recarregar])

  return { eventos, erro, recarregar }
}
