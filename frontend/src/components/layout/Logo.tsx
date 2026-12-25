import { Link } from 'react-router-dom'

interface LogoProps {
  onClick?: () => void
}

/** Marca original de FisioMarca: logo + wordmark "Fisio" (Poppins) + "MarCa" (Pacifico). */
export function Logo({ onClick }: LogoProps) {
  return (
    <Link
      to="/"
      onClick={onClick}
      className="navbar-brand fm-brand"
      aria-label="FisioMarca, ir al inicio"
    >
      <img src="/images/logos/fisio.png" alt="" className="fm-brand-logo" width={44} height={44} />
      <span className="fm-brand-name" aria-hidden="true">
        <span className="fm-brand-fisio">Fisio</span>
        <span className="fm-brand-marca">MarCa</span>
      </span>
    </Link>
  )
}
