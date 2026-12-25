import { Activity } from 'lucide-react'
import { Link } from 'react-router-dom'

interface LogoProps {
  inverted?: boolean
}

/** Marca tipográfica de FisioMarca (reemplaza al logo con brillo del sitio original). */
export function Logo({ inverted = false }: LogoProps) {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2.5 rounded-lg"
      aria-label="FisioMarca, ir al inicio"
    >
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-teal text-white shadow-sm shadow-primary/25">
        <Activity className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
      </span>
      <span
        className={`text-xl font-extrabold tracking-tight ${inverted ? 'text-white' : 'text-ink'}`}
      >
        Fisio<span className={inverted ? 'text-teal' : 'text-primary'}>Marca</span>
      </span>
    </Link>
  )
}
