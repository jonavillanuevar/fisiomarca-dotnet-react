import { LoaderCircle } from 'lucide-react'

/** Pantalla intermedia mientras se comprueba la sesión al cargar la SPA. */
export function AuthLoading() {
  return (
    <div role="status" aria-live="polite" className="fm-auth-page">
      <span className="inline-flex items-center gap-3 text-sm font-semibold text-[#64748b]">
        <LoaderCircle className="h-5 w-5 animate-spin text-[#0d6efd]" aria-hidden="true" />
        Comprobando sesión…
      </span>
    </div>
  )
}
