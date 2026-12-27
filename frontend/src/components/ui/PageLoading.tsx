import { LoaderCircle } from 'lucide-react'

interface PageLoadingProps {
  /** Variante para el área de trabajo del panel (respeta el tema claro/oscuro). */
  admin?: boolean
}

/** Indicador accesible mientras se descarga el chunk de una ruta cargada de forma diferida. */
export function PageLoading({ admin = false }: PageLoadingProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={
        admin
          ? 'flex min-h-[50vh] items-center justify-center'
          : 'flex min-h-[60vh] items-center justify-center bg-navy px-4 text-white'
      }
    >
      <span
        className={`inline-flex items-center gap-3 text-sm font-semibold ${
          admin ? 'text-muted' : 'text-white/70'
        }`}
      >
        <LoaderCircle className="h-5 w-5 animate-spin text-electric" aria-hidden="true" />
        Cargando…
      </span>
    </div>
  )
}
