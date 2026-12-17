import { useState } from 'react'
import { Loader2, MapPinned } from 'lucide-react'
import { Aviso } from '@/components/ui'
import { obterPosicao, type ErroPosicao, type Posicao } from '@/lib/cadastroPublico'

const MENSAGEM: Record<ErroPosicao, string> = {
  negada: 'A permissão de localização foi negada. Se quiser, libere nas configurações do navegador; ou siga sem ela.',
  indisponivel: 'Não foi possível descobrir sua localização agora. Você pode seguir sem ela.',
  tempo: 'A localização demorou demais para responder. Tente de novo ou siga sem ela.',
  sem_suporte: 'Este aparelho não permite compartilhar a localização. Você pode seguir sem ela.',
}

type Props = { posicao: Posicao | null; aoMudar: (posicao: Posicao | null) => void }

export default function BlocoLocalizacao({ posicao, aoMudar }: Props) {
  const [buscando, setBuscando] = useState(false)
  const [erro, setErro] = useState<ErroPosicao | null>(null)

  async function usarLocalizacao() {
    setErro(null)
    setBuscando(true)
    try {
      aoMudar(await obterPosicao())
    } catch (motivo) {
      setErro(motivo as ErroPosicao)
    } finally {
      setBuscando(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-marca-50 p-4 ring-1 ring-inset ring-marca-100">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-marca-700 shadow-sm">
          <MapPinned className="size-5" aria-hidden />
        </span>
        <div>
          <p className="text-sm font-bold text-tinta">Compartilhar minha localização</p>
          <p className="text-xs leading-relaxed text-tinta-600">
            Ajuda a equipe a encontrar o endereço certo. É opcional e só é enviada junto com o cadastro.
          </p>
        </div>
      </div>

      {posicao ? (
        <>
          <Aviso tom="sucesso">
            Localização capturada (precisão de cerca de {Math.max(1, Math.round(posicao.precisao))} m).
          </Aviso>
          <button type="button" onClick={() => aoMudar(null)} className="btn-secundario btn-pequeno self-start">
            Remover localização
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => void usarLocalizacao()}
          disabled={buscando}
          className="btn-secundario self-start"
        >
          {buscando ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <MapPinned className="size-4" aria-hidden />}
          {buscando ? 'Buscando localização…' : 'Usar minha localização'}
        </button>
      )}

      {erro && <Aviso tom="atencao">{MENSAGEM[erro]}</Aviso>}
    </div>
  )
}
