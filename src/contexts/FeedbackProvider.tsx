import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import {
  FeedbackContext,
  type FeedbackValue,
  type OpcoesConfirmar,
  type TomAviso,
} from './FeedbackContext'

type Toast = { id: number; texto: string; tom: TomAviso }
type Pendente = { opcoes: OpcoesConfirmar; resolver: (confirmado: boolean) => void }

const ICONE = { sucesso: CircleCheck, erro: CircleAlert, info: Info } as const
const COR: Record<TomAviso, string> = {
  sucesso: 'text-verde-300',
  erro: 'text-red-300',
  info: 'text-marca-300',
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [pendente, setPendente] = useState<Pendente | null>(null)
  const contador = useRef(0)
  const dialogo = useRef<HTMLDialogElement>(null)

  const avisar = useCallback((texto: string, tom: TomAviso = 'sucesso') => {
    const id = ++contador.current
    setToasts((lista) => [...lista, { id, texto, tom }])
    window.setTimeout(() => setToasts((lista) => lista.filter((t) => t.id !== id)), tom === 'erro' ? 6000 : 3500)
  }, [])

  const confirmar = useCallback(
    (opcoes: OpcoesConfirmar) => new Promise<boolean>((resolver) => setPendente({ opcoes, resolver })),
    [],
  )

  // Abre/fecha o <dialog> nativo (foco preso, Esc e fundo escuro de graça).
  useEffect(() => {
    const el = dialogo.current
    if (!el) return
    if (pendente && !el.open) el.showModal()
    if (!pendente && el.open) el.close()
  }, [pendente])

  function responder(confirmado: boolean) {
    pendente?.resolver(confirmado)
    setPendente(null)
  }

  const valor = useMemo<FeedbackValue>(() => ({ avisar, confirmar }), [avisar, confirmar])

  return (
    <FeedbackContext.Provider value={valor}>
      {children}

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 px-4 lg:bottom-8 print:hidden"
      >
        {toasts.map((t) => {
          const Icone = ICONE[t.tom]
          return (
            <div
              key={t.id}
              role={t.tom === 'erro' ? 'alert' : 'status'}
              className="pointer-events-auto flex max-w-md animate-surgir items-center gap-2.5 rounded-xl bg-tinta px-4 py-2.5 text-sm font-medium text-white shadow-elevado"
            >
              <Icone className={`size-5 shrink-0 ${COR[t.tom]}`} aria-hidden />
              {t.texto}
            </div>
          )
        })}
      </div>

      <dialog
        ref={dialogo}
        onCancel={(e) => {
          e.preventDefault()
          responder(false)
        }}
        onClick={(e) => {
          if (e.target === dialogo.current) responder(false)
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-0 shadow-elevado backdrop:bg-tinta/50 backdrop:backdrop-blur-sm"
      >
        {pendente && (
          <div className="flex animate-surgir flex-col gap-4 p-6">
            <div>
              <h2 className="text-base font-semibold text-tinta">{pendente.opcoes.titulo}</h2>
              {pendente.opcoes.mensagem && (
                <p className="mt-1.5 text-sm leading-relaxed text-tinta-600">{pendente.opcoes.mensagem}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn-secundario" onClick={() => responder(false)}>
                Cancelar
              </button>
              <button
                type="button"
                autoFocus
                className={pendente.opcoes.perigo ? 'btn bg-red-600 text-white hover:bg-red-700' : 'btn-primario'}
                onClick={() => responder(true)}
              >
                {pendente.opcoes.confirmar ?? 'Confirmar'}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </FeedbackContext.Provider>
  )
}
