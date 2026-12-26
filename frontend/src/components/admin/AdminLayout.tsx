import {
  ArrowUpRight,
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/auth-context'
import { Logo } from '../layout/Logo'

const adminLinks = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/reservas', label: 'Reservas', icon: CalendarDays, end: false },
  { to: '/admin/servicios', label: 'Servicios', icon: Sparkles, end: false },
]

/**
 * Layout exclusivo del panel de administración: sidebar navy fija en escritorio,
 * menú desplegable en móvil y área de trabajo clara. No usa la navbar/footer públicos.
 */
export function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    // Cierra el menú móvil al navegar entre secciones.
    // oxlint-disable-next-line react/set-state-in-effect
    setOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open])

  if (!user) {
    return null
  }

  const initial = (user.fullName.charAt(0) || 'A').toUpperCase()

  async function handleLogout() {
    setOpen(false)
    navigate('/', { replace: true })
    await logout()
  }

  const sidebar = (
    <div className="relative flex h-full flex-col overflow-y-auto bg-[linear-gradient(180deg,#061A4A_0%,#030F2B_100%)] px-5 py-6 text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 top-0 h-56 w-56 rounded-full bg-electric/25 blur-3xl"
      />
      <div className="relative flex items-center justify-between gap-3">
        <Logo to="/admin" onClick={() => setOpen(false)} />
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Cerrar menú del panel"
          className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-white/75 transition hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="relative mt-8 flex items-center gap-3 rounded-[1.4rem] border border-white/10 bg-white/[0.06] p-3.5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-electric text-sm font-extrabold text-white shadow-[0_0_0_4px_rgba(31,91,255,0.22)]">
          {initial}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold" title={user.fullName}>
            {user.fullName}
          </p>
          <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-electric-soft">
            Administrador
          </p>
        </div>
      </div>

      <nav className="relative mt-7 space-y-1.5" aria-label="Navegación del panel">
        {adminLinks.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-[1.1rem] px-4 py-3 text-sm font-bold transition ${
                isActive
                  ? 'bg-electric text-white shadow-[0_16px_32px_-16px_rgba(31,91,255,0.95)]'
                  : 'text-white/65 hover:bg-white/[0.07] hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="relative mt-7 rounded-[1.4rem] border border-white/10 bg-white/[0.04] p-4">
        <p className="text-xs leading-relaxed text-white/55">
          Los cambios que hagas aquí se reflejan en la web pública y en la agenda de la clínica.
        </p>
      </div>

      <div className="relative mt-auto space-y-2 pt-8">
        <Link
          to="/"
          onClick={() => setOpen(false)}
          className="flex items-center justify-between rounded-[1.1rem] border border-white/10 px-4 py-3 text-sm font-bold text-white/75 transition hover:bg-white/[0.06] hover:text-white"
        >
          Ver web pública
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex w-full items-center gap-2 rounded-[1.1rem] px-4 py-3 text-sm font-bold text-white/60 transition hover:bg-white/[0.06] hover:text-white"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Cerrar sesión
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-mist text-ink">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 lg:block">{sidebar}</aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-navy-deep px-4 text-white lg:hidden">
        <Logo to="/admin" />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir menú del panel"
          aria-expanded={open}
          className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white transition hover:bg-white/10"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú del panel">
          <button
            type="button"
            aria-label="Cerrar menú del panel"
            onClick={() => setOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default bg-navy-deep/65 backdrop-blur-sm"
          />
          <aside className="absolute inset-y-0 left-0 w-[min(19rem,88vw)] shadow-[30px_0_80px_-30px_rgba(3,15,43,0.9)]">
            {sidebar}
          </aside>
        </div>
      )}

      <main className="lg:pl-72">
        <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
