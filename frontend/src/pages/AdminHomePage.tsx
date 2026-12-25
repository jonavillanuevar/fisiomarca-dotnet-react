import { ArrowRight, CheckCircle2, CircleAlert, LayoutDashboard, LogOut, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthCard } from '../components/auth/AuthCard'
import { AuthHero } from '../components/auth/AuthHero'
import { ButtonIcon } from '../components/ui/Button'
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
    // Navega primero para que la ruta protegida actual no compita con la redirección a /login.
    navigate('/', { replace: true })
    await logout()
  }

  return (
    <>
      <AuthHero
        eyebrow="Panel de administración"
        title={
          <>
            Bienvenido,{' '}
            <em className="mt-2 inline-block bg-aqua px-2 pb-1.5 pt-0.5 text-[0.82em] not-italic leading-[0.95] text-ink">
              {firstName}
            </em>
          </>
        }
        description="Tu acceso de administrador está activo. El panel completo con servicios, reservas, indicadores y exportaciones llegará en la siguiente porción."
      />

      <AuthCard wide>
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          <section className="lg:col-span-7" aria-labelledby="admin-upcoming-title">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
              Siguientes módulos
            </p>
            <h2
              id="admin-upcoming-title"
              className="mt-2 font-display text-2xl font-extrabold uppercase tracking-[-0.03em] text-ink [font-stretch:90%] sm:text-3xl"
            >
              El panel está en construcción
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/65">
              Estas son las secciones que se habilitarán en la porción 4, reutilizando la misma
              sesión y el mismo control de roles.
            </p>

            <ul className="mt-6 divide-y divide-ink/[0.07] border-y border-ink/[0.07]">
              {upcomingModules.map((module) => (
                <li key={module.number} className="flex items-start gap-3.5 py-3.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[2px] bg-ink font-mono text-[10px] font-semibold text-aqua">
                    {module.number}
                  </span>
                  <div>
                    <p className="text-sm font-extrabold tracking-[-0.01em] text-ink">
                      {module.title}
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed text-ink/65">
                      {module.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <div className="lg:col-span-5">
            <section
              aria-labelledby="admin-session-title"
              className="relative overflow-hidden rounded-[3px] border border-paper/15 bg-ink p-5 text-paper sm:p-6"
            >
              <div aria-hidden="true" className="bg-grid-dark pointer-events-none absolute inset-0" />
              <div className="relative">
                <span className="grid h-11 w-11 place-items-center rounded-[2px] bg-aqua text-ink shadow-[3px_3px_0_0_#f4f1ea]">
                  <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-4 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-aqua">
                  Sesión de administrador
                </p>
                <h2
                  id="admin-session-title"
                  className="mt-2 font-display text-xl font-extrabold uppercase tracking-[-0.02em] [font-stretch:90%]"
                >
                  Acceso verificado
                </h2>

                <div className="mt-4">
                  {health === 'loading' && (
                    <p className="text-sm font-semibold text-paper/60">
                      Comprobando permisos con la API…
                    </p>
                  )}
                  {health === 'ok' && (
                    <p className="flex items-start gap-2.5 rounded-[2px] border border-aqua/25 bg-aqua/[0.08] px-3.5 py-2.5 text-sm font-semibold text-aqua">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      El endpoint de administración respondió correctamente.
                    </p>
                  )}
                  {health === 'error' && (
                    <p className="flex items-start gap-2.5 rounded-[2px] border border-red-300/30 bg-red-500/10 px-3.5 py-2.5 text-sm font-semibold text-red-100">
                      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      {healthError}
                    </p>
                  )}
                </div>

                <dl className="mt-5 space-y-2.5 border-t border-white/10 pt-5 text-sm">
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-white/50">Nombre</dt>
                    <dd className="text-right font-semibold text-white">{user.fullName}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-white/50">Correo</dt>
                    <dd className="text-right font-semibold text-white">{user.email}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-white/50">Rol</dt>
                    <dd className="inline-flex items-center gap-1.5 rounded-[2px] bg-paper/[0.08] px-2 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-aqua">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      {roleLabel(user.role)}
                    </dd>
                  </div>
                </dl>

                <Link to="/" className="btn btn-primary btn-sm mt-6 w-full justify-center">
                  Ver la web pública
                  <ButtonIcon>
                    <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                  </ButtonIcon>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-[2px] px-3 py-2.5 text-sm font-semibold text-paper/65 transition hover:bg-paper/[0.06] hover:text-paper"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Cerrar sesión
                </button>
              </div>
            </section>
          </div>
        </div>
      </AuthCard>
    </>
  )
}
