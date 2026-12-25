import { CircleAlert, RefreshCw } from 'lucide-react'

interface ErrorStateProps {
  message: string
  onRetry: () => void
}

/** Mensaje de error con botón para reintentar la carga. */
export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-4 rounded-3xl border border-coral/20 bg-coral/5 px-6 py-10 text-center"
    >
      <span className="grid h-12 w-12 place-items-center rounded-full bg-coral/15 text-coral">
        <CircleAlert className="h-6 w-6" aria-hidden="true" />
      </span>
      <div>
        <p className="font-semibold text-ink">No pudimos cargar la información</p>
        <p className="mt-1 text-sm text-ink/65">{message}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        Reintentar
      </button>
    </div>
  )
}
