import { LoaderCircle } from 'lucide-react'

/** Pantalla intermedia mientras se comprueba la sesión al cargar la SPA. */
export function AuthLoading() {
  return (
    <section className="flex min-h-[70vh] items-center justify-center bg-navy px-4 text-white">
      <span className="inline-flex items-center gap-3 text-sm font-semibold text-white/70">
        <LoaderCircle className="h-5 w-5 animate-spin text-electric-soft" aria-hidden="true" />
        Comprobando sesión…
      </span>
    </section>
  )
}
