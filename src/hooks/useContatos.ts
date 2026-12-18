import { useCallback, useEffect, useState } from 'react'
import { listarContatos, type ContatoLista } from '@/lib/contatos'

/** Carrega os pré-cadastros. `contatos` é null enquanto carrega. */
export function useContatos() {
  const [contatos, setContatos] = useState<ContatoLista[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  const recarregar = useCallback(async () => {
    const resposta = await listarContatos()
    if (resposta.dados === null) setErro(resposta.erro)
    else {
      setErro(null)
      setContatos(resposta.dados)
    }
  }, [])

  useEffect(() => {
    void recarregar()
  }, [recarregar])

  return { contatos, erro, recarregar }
}
