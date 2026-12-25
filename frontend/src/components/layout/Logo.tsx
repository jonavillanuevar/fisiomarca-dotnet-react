import { Activity } from 'lucide-react'
import { Link } from 'react-router-dom'

interface LogoProps {
  inverted?: boolean
}

/** Marca tipográfica de FisioMarca: icono en degradado + wordmark. */
export function Logo({ inverted = false }: LogoProps) {
  return (
    <Link
      to="/"
      className="group inline-flex items-center gap-2.5 rounded-xl"
      aria-label="FisioMarca, ir al inicio"
    >
      <span className="relative grid h-10 w-10 place-items-center overflow-hidden rounded-[0.85rem] bg-gradient-to-br from-ocean via-primary to-teal text-white shadow-[0_10px_22px_-8px_rgba(25,179,166,0.75)] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
        <span
          aria-hidden="true"
          className="absolute -right-2 -top-2 h-5 w-5 rounded-full bg-aqua/60 blur-md"
        />
        <Activity className="relative h-5 w-5" strokeWidth={2.6} aria-hidden="true" />
      </span>
      <span
        className={`text-[1.35rem] font-extrabold leading-none tracking-[-0.035em] ${
          inverted ? 'text-white' : 'text-ink'
        }`}
      >
        Fisio
        <span className={inverted ? 'text-accent-light' : 'text-primary'}>Marca</span>
      </span>
    </Link>
  )
}
