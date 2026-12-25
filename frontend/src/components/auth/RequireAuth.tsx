import { ShieldAlert } from 'lucide-react'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/auth-context'
import { homePathForRole } from '../../lib/auth'
import type { UserRole } from '../../types/auth'
import { AuthCard } from './AuthCard'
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
    <AuthCard>
      <div className="flex flex-col items-start gap-4">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-[#e7f1ff] text-[#0d6efd]">
          <ShieldAlert className="h-7 w-7" aria-hidden="true" />
        </span>
        <div>
          <h2 className="auth-title text-[1.6rem]">Acceso restringido</h2>
          <p className="text-[#64748b]">
            Esta zona es solo para administradores. Tu sesión es de tipo{' '}
            <strong className="font-bold text-[#0f172a]">
              {currentRole === 'Admin' ? 'Administrador' : 'Cliente'}
            </strong>
            . El panel de administración requiere el rol {role}.
          </p>
        </div>
        <div className="auth-actions w-full">
          <Link to={homePathForRole(currentRole)} className="btn btn-fm-primary">
            {currentRole === 'Admin' ? 'Ir al panel' : 'Ir a mi cuenta'}
          </Link>
          <Link to="/" className="btn btn-fm-outline">
            Volver al inicio
          </Link>
        </div>
      </div>
    </AuthCard>
  )
}
