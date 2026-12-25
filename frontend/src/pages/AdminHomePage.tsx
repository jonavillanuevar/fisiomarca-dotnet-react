import { ArrowRight, CheckCircle2, CircleAlert, LogOut } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth-context'
import { roleLabel } from '../lib/auth'
import { ApiError, getAdminHealth } from '../lib/authApi'

const upcomingModules = [
  { number: '01', title: 'Servicios', description: 'Alta, edición y activación del catálogo.' },
  { number: '02', title: 'Reservas', description: 'Agenda, estados, reprogramación y WhatsApp.' },
  { number: '03', title: 'Dashboard', description: 'Indicadores por rango e Ingresos (S/).' },
  { number: '04', title: 'Exportaciones', description: 'Descarga de reportes en PDF y Excel.' },
]

type HealthState = 'loading' | 'ok' | 'error'

export function AdminHomePage() {
  const { user, withAuth, logout } = useAuth()
  const navigate = useNavigate()
  const [health, setHealth] = useState<HealthState>('loading')
  const [healthError, setHealthError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    withAuth((token) => getAdminHealth(token))
      .then(() => {
        if (active) setHealth('ok')
      })
      .catch((error: unknown) => {
        if (!active) return
        setHealth('error')
        setHealthError(
          error instanceof ApiError
            ? error.message
            : 'No se pudo verificar la sesión de administrador.',
        )
      })

    return () => {
      active = false
    }
  }, [withAuth])

  if (!user) {
    return null
  }

  const firstName = user.fullName.split(' ')[0] || user.fullName

  async function handleLogout() {
    navigate('/', { replace: true })
    await logout()
  }

  return (
    <div className="client-panel">
      <div className="panel-card mb-4">
        <div className="flex flex-col justify-between gap-3 p-4 md:flex-row md:items-center md:p-5">
          <h1 className="panel-welcome-title">Hola, {firstName}!</h1>
          <div className="flex flex-wrap items-center gap-2">
            <span className="btn btn-primary panel-tab">Dashboard</span>
            <Link to="/" className="btn btn-outline-primary panel-tab">
              Ver la web pública
            </Link>
            <button type="button" onClick={handleLogout} className="btn btn-outline-primary panel-tab">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Cerrar sesión
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="panel-card p-5 md:p-6 lg:col-span-7" aria-labelledby="admin-upcoming-title">
          <p className="mb-1 text-sm font-bold uppercase tracking-[0.08em] text-[#0d6efd]">
            Panel de administración
          </p>
          <h2 id="admin-upcoming-title" className="panel-section-title mb-2 text-[1.7rem]">
            El panel está en construcción
          </h2>
          <p className="panel-subtitle mb-4">
            Estas son las secciones que se habilitarán en la porción 4, reutilizando la misma
            sesión y el mismo control de roles.
          </p>

          <ul className="divide-y divide-[#eef2f7] border-y border-[#eef2f7]">
            {upcomingModules.map((module) => (
              <li key={module.number} className="flex items-start gap-3.5 py-4">
                <span className="module-number" aria-hidden="true">
                  {module.number}
                </span>
                <div>
                  <p className="font-bold text-[#0f172a]">{module.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-[#64748b]">{module.description}</p>
                </div>
              </li>
            ))}
          </ul>

          <Link to="/servicios" className="btn btn-fm-primary mt-5">
            Ver servicios
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>

        <section className="panel-card h-fit p-5 md:p-6 lg:col-span-5" aria-labelledby="admin-session-title">
          <div className="mb-4 flex items-center gap-3">
            <div className="profile-avatar" aria-hidden="true">
              {(user.fullName.charAt(0) || 'A').toUpperCase()}
            </div>
            <div>
              <h2 id="admin-session-title" className="panel-section-title">
                Sesión de administrador
              </h2>
              <p className="panel-subtitle">Acceso verificado</p>
            </div>
          </div>

          <div>
            {health === 'loading' && (
              <p className="status-badge status-muted">Comprobando permisos con la API…</p>
            )}
            {health === 'ok' && (
              <p className="status-badge status-ok">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                El endpoint de administración respondió correctamente.
              </p>
            )}
            {health === 'error' && (
              <p className="status-badge status-error">
                <CircleAlert className="h-4 w-4" aria-hidden="true" />
                {healthError}
              </p>
            )}
          </div>

          <dl className="mt-5 space-y-2.5 border-t border-[#eef2f7] pt-4 text-sm">
            <div className="flex items-start justify-between gap-4">
              <dt className="text-[#64748b]">Nombre</dt>
              <dd className="text-right font-semibold text-[#0f172a]">{user.fullName}</dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-[#64748b]">Correo</dt>
              <dd className="text-right font-semibold text-[#0f172a]">{user.email}</dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-[#64748b]">Rol</dt>
              <dd className="status-badge status-muted">{roleLabel(user.role)}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  )
}
