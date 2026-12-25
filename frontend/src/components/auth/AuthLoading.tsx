import { LoaderCircle } from 'lucide-react'

/** Pantalla intermedia mientras se comprueba la sesión al cargar la SPA. */
export function AuthLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-grid-dark flex min-h-[75vh] items-center justify-center bg-night text-white"
    >
      <span className="inline-flex items-center gap-3 text-sm font-semibold text-white/70">
        <LoaderCircle className="h-5 w-5 animate-spin text-aqua motion-reduce:animate-none" aria-hidden="true" />
        Comprobando sesión…
      </span>
    </div>
  )
}
