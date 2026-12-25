import { CircleAlert, RefreshCw } from 'lucide-react'
import { ButtonIcon } from './Button'

interface ErrorStateProps {
  message: string
  onRetry: () => void
}

/** Mensaje de error con botón para reintentar la carga. */
export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-5 rounded-[2rem] border border-coral/20 bg-white px-6 py-12 text-center shadow-[0_24px_60px_-40px_rgba(7,24,38,0.4)]"
    >
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-coral to-ember text-night shadow-[0_16px_30px_-12px_rgba(255,107,74,0.7)]">
        <CircleAlert className="h-6 w-6" aria-hidden="true" />
      </span>
      <div>
        <p className="text-lg font-extrabold tracking-[-0.02em] text-ink">
          No pudimos cargar la información
        </p>
        <p className="mt-1.5 text-sm text-ink/60">{message}</p>
      </div>
      <button type="button" onClick={onRetry} className="btn btn-ocean btn-sm">
        <ButtonIcon>
          <RefreshCw className="h-4 w-4" />
        </ButtonIcon>
        Reintentar
      </button>
    </div>
  )
}
