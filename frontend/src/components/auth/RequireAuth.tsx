import { ArrowRight, ShieldAlert } from 'lucide-react'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/auth-context'
import { homePathForRole } from '../../lib/auth'
import type { UserRole } from '../../types/auth'
import { ButtonIcon } from '../ui/Button'
import { AuthCard } from './AuthCard'
import { AuthHero } from './AuthHero'
import { AuthLoading } from './AuthLoading'

interface RequireAuthProps {
  role?: UserRole
}

/**
 * Protege rutas privadas: sin sesión redirige a /login; con rol insuficiente muestra un 403 amigable.
 * El backend sigue siendo la autoridad final (devuelve 401/403 aunque alguien fuerce la navegación).
 */
export function RequireAuth({ role }: RequireAuthProps) {
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <AuthLoading />
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (role && user.role !== role) {
    return <Forbidden role={role} currentRole={user.role} />
  }

  return <Outlet />
}

function Forbidden({ role, currentRole }: { role: UserRole; currentRole: UserRole }) {
  return (
    <>
      <AuthHero
        eyebrow="Acceso restringido"
        title={
          <>
            Esta zona es solo para{' '}
            <em className="mt-2 inline-block bg-aqua px-2 pb-1.5 pt-0.5 text-[0.82em] not-italic leading-[0.95] text-ink">
              administradores
            </em>
          </>
        }
        description="Tu cuenta no tiene permisos para entrar aquí. Puedes volver a tu espacio personal o seguir explorando la web pública."
      />
      <AuthCard>
        <div className="flex flex-col items-start gap-5">
          <span className="grid h-14 w-14 place-items-center rounded-[2px] bg-aqua text-ink shadow-[4px_4px_0_0_#07131c]">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-lg font-extrabold tracking-[-0.02em] text-ink">
              No tienes permiso para ver esta página
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink/65">
              Tu sesión es de tipo{' '}
              <strong className="font-bold text-ink">
                {currentRole === 'Admin' ? 'Administrador' : 'Cliente'}
              </strong>
              . El panel de administración requiere el rol {role}.
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:flex-row">
            <Link to={homePathForRole(currentRole)} className="btn btn-primary btn-sm justify-center">
              {currentRole === 'Admin' ? 'Ir al panel' : 'Ir a mi cuenta'}
              <ButtonIcon>
                <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
              </ButtonIcon>
            </Link>
            <Link to="/" className="btn btn-outline btn-sm justify-center">
              Volver al inicio
            </Link>
          </div>
        </div>
      </AuthCard>
    </>
  )
}
