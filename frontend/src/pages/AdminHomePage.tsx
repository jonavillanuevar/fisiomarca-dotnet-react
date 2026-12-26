import { ArrowUpRight, LogOut } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth-context'

const upcomingModules = [
  { number: '01', title: 'Servicios', description: 'Alta, edición y activación del catálogo.' },
  { number: '02', title: 'Reservas', description: 'Agenda, estados, reprogramación y WhatsApp.' },
  { number: '03', title: 'Dashboard', description: 'Indicadores por rango e Ingresos (S/).' },
  { number: '04', title: 'Exportaciones', description: 'Descarga de reportes en PDF y Excel.' },
]

export function AdminHomePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  if (!user) {
    return null
  }

  const firstName = user.fullName.split(' ')[0] || user.fullName

  async function handleLogout() {
    navigate('/', { replace: true })
    await logout()
  }

  return (
    <div className="bg-mist">
      <section className="relative overflow-hidden bg-navy pb-16 pt-36 text-white lg:pt-44">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full bg-electric/30 blur-3xl"
        />
        <div className="v2-container relative">
          <span className="v2-chip border border-white/20 bg-white/10 text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-electric-soft" aria-hidden="true" />
            Panel de administración
          </span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-[-0.045em] sm:text-5xl lg:text-6xl">
            Hola, {firstName}.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70">
            Tu acceso de administrador está activo. El panel completo con servicios, reservas,
            indicadores y exportaciones llegará en la siguiente porción.
          </p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <span className="v2-btn v2-btn-white v2-btn-sm">Dashboard</span>
            <Link to="/" className="v2-btn v2-btn-outline-light v2-btn-sm">
              Ver la web pública
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <button type="button" onClick={handleLogout} className="v2-btn v2-btn-outline-light v2-btn-sm">
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Cerrar sesión
            </button>
          </div>
        </div>
      </section>

      <section className="relative z-10 pb-20 pt-10">
        <div className="v2-container">
          <section
            className="mx-auto max-w-3xl rounded-[2rem] border border-line bg-white p-6 shadow-[0_28px_60px_-35px_rgba(3,15,43,0.4)] sm:p-8"
            aria-labelledby="admin-upcoming-title"
          >
            <span className="v2-eyebrow text-electric">Siguientes módulos</span>
            <h2
              id="admin-upcoming-title"
              className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-ink"
            >
              El panel está en construcción
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Estas son las secciones que se habilitarán en la porción 4, reutilizando la misma
              sesión y el mismo control de roles.
            </p>

            <ul className="mt-6 divide-y divide-line border-y border-line">
              {upcomingModules.map((module) => (
                <li key={module.number} className="flex items-start gap-4 py-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-electric/10 text-xs font-extrabold text-electric">
                    {module.number}
                  </span>
                  <div>
                    <p className="font-bold text-ink">{module.title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted">{module.description}</p>
                  </div>
                </li>
              ))}
            </ul>

            <Link to="/servicios" className="v2-btn v2-btn-blue mt-6">
              Ver servicios
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </section>
        </div>
      </section>
    </div>
  )
}
