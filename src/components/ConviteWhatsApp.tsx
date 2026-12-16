import { useState } from 'react'
import { linkWhatsapp, type Convite } from '@/lib/usuarios'

type Props = {
  convite: Convite
  onFechar?: () => void
}

export default function ConviteWhatsApp({ convite, onFechar }: Props) {
  const [copiado, setCopiado] = useState(false)

  async function copiar() {
    try {
      await navigator.clipboard.writeText(convite.link)
      setCopiado(true)
    } catch {
      setCopiado(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded border border-emerald-200 bg-emerald-50 p-4">
      <p className="text-sm text-emerald-900">
        Link de acesso de <strong>{convite.nome}</strong> pronto. Envie pelo WhatsApp: a mensagem já vem
        escrita, é só apertar enviar.
      </p>
      <div className="flex flex-wrap gap-2">
        <a
          href={linkWhatsapp(convite)}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
        >
          Enviar pelo WhatsApp
        </a>
        <button
          type="button"
          onClick={() => void copiar()}
          className="rounded border border-slate-300 bg-white px-4 py-2 text-sm hover:bg-slate-100"
        >
          {copiado ? 'Link copiado!' : 'Copiar link'}
        </button>
        {onFechar && (
          <button type="button" onClick={onFechar} className="px-2 py-2 text-sm text-slate-600 underline">
            Fechar
          </button>
        )}
      </div>
      <p className="text-xs text-slate-600">
        O link só pode ser usado uma vez e vence depois de algum tempo. Se isso acontecer, use “Novo link”
        na lista de usuários.
      </p>
    </div>
  )
}
