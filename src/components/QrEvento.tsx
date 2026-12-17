import { useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'

type Props = {
  nome: string
  url: string
  /** Nome do arquivo baixado, sem extensão */
  arquivo: string
}

export default function QrEvento({ nome, url, arquivo }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [copiado, setCopiado] = useState(false)

  function baixar() {
    if (!canvas.current) return
    const link = document.createElement('a')
    link.href = canvas.current.toDataURL('image/png')
    link.download = `qr-${arquivo}.png`
    link.click()
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url)
      setCopiado(true)
    } catch {
      setCopiado(false)
    }
  }

  const botao = 'rounded border border-slate-300 bg-white px-3 py-2 text-sm hover:bg-slate-100 print:hidden'

  return (
    <div className="flex flex-col items-center gap-3 rounded border border-slate-200 bg-white p-4">
      <p className="hidden text-center text-2xl font-semibold print:block">{nome}</p>
      {/* Desenhado em alta resolução (serve para baixar e imprimir) e reduzido pela largura do contêiner. */}
      <div className="w-72 max-w-full print:w-[14cm]">
        <QRCodeCanvas
          ref={canvas}
          value={url}
          size={1024}
          level="M"
          marginSize={2}
          style={{ width: '100%', height: 'auto' }}
        />
      </div>
      <p className="break-all text-center text-sm text-slate-600">{url}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={baixar} className={botao}>
          Baixar PNG
        </button>
        <button type="button" onClick={() => void copiar()} className={botao}>
          {copiado ? 'Link copiado!' : 'Copiar link'}
        </button>
        <button type="button" onClick={() => window.print()} className={botao}>
          Imprimir cartaz
        </button>
        <a href={url} target="_blank" rel="noopener noreferrer" className={botao}>
          Abrir página
        </a>
      </div>
    </div>
  )
}
