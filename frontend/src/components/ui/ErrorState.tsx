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
      className="flex flex-col items-center gap-5 rounded-[3px] border border-ink/20 bg-white px-6 py-12 text-center"
    >
      <span className="grid h-14 w-14 place-items-center rounded-[2px] bg-ink text-aqua shadow-[4px_4px_0_0_#5eead4]">
        <CircleAlert className="h-6 w-6" aria-hidden="true" />
      </span>
      <div>
        <p className="font-display text-lg font-extrabold uppercase tracking-[-0.02em] text-ink [font-stretch:94%]">
          No pudimos cargar la información
        </p>
        <p className="mt-1.5 text-sm text-ink/65">{message}</p>
      </div>
      <button type="button" onClick={onRetry} className="btn btn-primary btn-sm">
        <ButtonIcon>
          <RefreshCw className="h-4 w-4" />
        </ButtonIcon>
        Reintentar
      </button>
    </div>
  )
}
