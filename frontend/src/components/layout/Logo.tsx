import { Activity } from 'lucide-react'
import { Link } from 'react-router-dom'

interface LogoProps {
  to?: string
  onClick?: () => void
}

/** Marca para la v2: símbolo en píldora azul + wordmark geométrico. */
export function Logo({ to = '/', onClick }: LogoProps) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="inline-flex items-center gap-2.5"
      aria-label="FisioMarca, ir al inicio"
    >
      <span className="grid h-9 w-9 place-items-center rounded-full bg-electric text-white shadow-[0_0_0_4px_rgba(31,91,255,0.22)]">
        <Activity className="h-[18px] w-[18px]" strokeWidth={2.6} aria-hidden="true" />
      </span>
      <span className="text-[1.08rem] font-extrabold tracking-[-0.035em] text-white">
        Fisio<span className="text-electric-soft">Marca</span>
      </span>
    </Link>
  )
}
