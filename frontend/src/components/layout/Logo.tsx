import { Link } from 'react-router-dom'

interface LogoProps {
  inverted?: boolean
}

/** Marca tipográfica de Temple: bloque con la T, wordmark en Archivo y descriptor en mono. */
export function Logo({ inverted = false }: LogoProps) {
  return (
    <Link
      to="/"
      className="group inline-flex items-center gap-3 rounded-[2px]"
      aria-label="Temple, ir al inicio"
    >
      <span
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-[2px] transition-transform duration-300 group-hover:-translate-y-0.5 ${
          inverted
            ? 'bg-aqua text-ink shadow-[3px_3px_0_0_#f4f1ea]'
            : 'bg-ink text-aqua shadow-[3px_3px_0_0_#5eead4]'
        }`}
      >
        <span
          aria-hidden="true"
          className="font-display text-[1.45rem] font-extrabold leading-none [font-stretch:94%]"
        >
          T
        </span>
      </span>
      <span className="flex flex-col gap-1">
        <span
          className={`font-display text-[1.15rem] font-extrabold uppercase leading-none [font-stretch:118%] ${
            inverted ? 'text-paper' : 'text-ink'
          }`}
        >
          Temple
        </span>
        <span
          className={`font-mono text-[7px] font-semibold uppercase leading-none tracking-[0.16em] ${
            inverted ? 'text-paper/60' : 'text-ink/55'
          }`}
        >
          Fisioterapia y rehabilitación
        </span>
      </span>
    </Link>
  )
}
