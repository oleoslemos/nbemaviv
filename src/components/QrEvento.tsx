import { useRef } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { Copy, Download, ExternalLink, Printer, Share2 } from 'lucide-react'
import { useFeedback } from '@/hooks/useFeedback'

type Props = {
  nome: string
  url: string
  /** Nome do arquivo baixado, sem extensão */
  arquivo: string
}

export default function QrEvento({ nome, url, arquivo }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { avisar } = useFeedback()
  const podeCompartilhar = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  function baixar() {
    if (!canvas.current) return
    const link = document.createElement('a')
    link.href = canvas.current.toDataURL('image/png')
    link.download = `qr-${arquivo}.png`
    link.click()
    avisar('QR code baixado.')
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url)
      avisar('Link copiado.')
    } catch {
      avisar('Não foi possível copiar. Selecione o link e copie manualmente.', 'erro')
    }
  }

  async function compartilhar() {
    try {
      await navigator.share({ title: nome, text: `Cadastro: ${nome}`, url })
    } catch {
      // A pessoa fechou a janela de compartilhar: nada a fazer.
    }
  }

  return (
    <div className="cartao flex flex-col items-center gap-5 p-5 sm:p-7 print:gap-8 print:shadow-none">
      <p className="hidden text-center text-4xl font-extrabold print:block">{nome}</p>

      {/* Desenhado em alta resolução (serve para baixar e imprimir) e reduzido pela largura do contêiner. */}
      <div className="w-full max-w-72 rounded-3xl bg-white p-3 shadow-cartao ring-1 ring-tinta-200 print:w-[14cm] print:max-w-none print:shadow-none print:ring-0">
        <QRCodeCanvas
          ref={canvas}
          value={url}
          size={1024}
          level="M"
          marginSize={1}
          fgColor="#062b54"
          bgColor="#ffffff"
          style={{ width: '100%', height: 'auto', display: 'block' }}
        />
      </div>

      <p className="hidden text-center text-2xl font-semibold print:block">Aponte a câmera do celular para se cadastrar</p>

      <button
        type="button"
        onClick={() => void copiar()}
        className="flex max-w-full items-center gap-2 rounded-full bg-marca-50 px-4 py-2 text-sm font-medium text-marca-800 transition hover:bg-marca-100 print:bg-transparent print:text-lg"
        title="Copiar link"
      >
        <span className="truncate">{url.replace(/^https?:\/\//, '')}</span>
        <Copy className="size-4 shrink-0 print:hidden" aria-hidden />
      </button>

      <div className="grid w-full grid-cols-2 gap-2 print:hidden">
        <button type="button" onClick={baixar} className="btn-primario col-span-2">
          <Download className="size-5" aria-hidden /> Baixar PNG
        </button>
        {podeCompartilhar && (
          <button type="button" onClick={() => void compartilhar()} className="btn-secundario">
            <Share2 className="size-4" aria-hidden /> Compartilhar
          </button>
        )}
        <button type="button" onClick={() => void copiar()} className="btn-secundario">
          <Copy className="size-4" aria-hidden /> Copiar link
        </button>
        <button type="button" onClick={() => window.print()} className="btn-secundario">
          <Printer className="size-4" aria-hidden /> Imprimir
        </button>
        <a href={url} target="_blank" rel="noopener noreferrer" className="btn-secundario">
          <ExternalLink className="size-4" aria-hidden /> Abrir página
        </a>
      </div>
    </div>
  )
}
