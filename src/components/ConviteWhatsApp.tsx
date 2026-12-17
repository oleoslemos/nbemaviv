import { Copy, MessageCircle, X } from 'lucide-react'
import { useFeedback } from '@/hooks/useFeedback'
import { linkWhatsapp, type Convite } from '@/lib/usuarios'

type Props = {
  convite: Convite
  onFechar?: () => void
}

export default function ConviteWhatsApp({ convite, onFechar }: Props) {
  const { avisar } = useFeedback()

  async function copiar() {
    try {
      await navigator.clipboard.writeText(convite.link)
      avisar('Link copiado.')
    } catch {
      avisar('Não foi possível copiar o link.', 'erro')
    }
  }

  return (
    <div className="relative flex animate-surgir flex-col gap-4 overflow-hidden rounded-2xl bg-verde-50 p-5 ring-1 ring-inset ring-verde-200">
      <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-verde-500" />
      {onFechar && (
        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar"
          className="absolute right-2 top-2 grid size-10 place-items-center rounded-xl text-verde-800 hover:bg-verde-100"
        >
          <X className="size-5" aria-hidden />
        </button>
      )}
      <p className="pr-8 pl-1 text-sm leading-relaxed text-verde-900">
        Link de acesso de <strong>{convite.nome}</strong> pronto. Envie pelo WhatsApp: a mensagem já vem escrita, é só
        apertar enviar.
      </p>
      <div className="flex flex-wrap gap-2 pl-1">
        <a
          href={linkWhatsapp(convite)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn bg-verde-700 text-white shadow-sm hover:bg-verde-800"
        >
          <MessageCircle className="size-5" aria-hidden /> Enviar pelo WhatsApp
        </a>
        <button type="button" onClick={() => void copiar()} className="btn-secundario">
          <Copy className="size-4" aria-hidden /> Copiar link
        </button>
      </div>
      <p className="pl-1 text-xs text-verde-900/80">
        O link só pode ser usado uma vez e vence depois de algum tempo. Se isso acontecer, use “Novo link” na lista de
        usuários.
      </p>
    </div>
  )
}
