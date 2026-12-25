import { Activity } from 'lucide-react'
import { Link } from 'react-router-dom'

interface LogoProps {
  inverted?: boolean
}

/** Marca tipográfica de FisioMarca: icono plano con sombra dura + wordmark. */
export function Logo({ inverted = false }: LogoProps) {
  return (
    <Link
      to="/"
      className="group inline-flex items-center gap-2.5 rounded-xl"
      aria-label="FisioMarca, ir al inicio"
    >
      <span className="grid h-10 w-10 place-items-center rounded-[0.85rem] bg-primary text-white shadow-[3px_3px_0_0_#5eead4] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
        <Activity className="h-5 w-5" strokeWidth={2.6} aria-hidden="true" />
      </span>
      <span
        className={`text-[1.35rem] font-extrabold leading-none tracking-[-0.035em] ${
          inverted ? 'text-white' : 'text-ink'
        }`}
      >
        Fisio
        <span className={inverted ? 'text-aqua' : 'text-primary'}>Marca</span>
      </span>
    </Link>
  )
}
