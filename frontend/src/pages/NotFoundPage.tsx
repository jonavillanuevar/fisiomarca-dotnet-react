import { Link } from 'react-router-dom'
import { AuthCard } from '../components/auth/AuthCard'

export function NotFoundPage() {
  return (
    <AuthCard>
      <div className="text-center">
        <p className="fm-404-code">404</p>
        <h1 className="auth-title text-[1.8rem]">Página no encontrada</h1>
        <p className="mx-auto mb-5 max-w-lg text-[#64748b]">
          Puede que el enlace haya cambiado o que la página ya no exista. Te invitamos a volver al
          inicio o revisar nuestros servicios.
        </p>
        <div className="auth-actions justify-center">
          <Link to="/" className="btn btn-fm-primary">
            Volver al inicio
          </Link>
          <Link to="/servicios" className="btn btn-fm-outline">
            Ver servicios
          </Link>
        </div>
      </div>
    </AuthCard>
  )
}
