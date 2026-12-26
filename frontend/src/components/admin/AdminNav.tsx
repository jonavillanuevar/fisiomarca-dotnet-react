import { CalendarDays, LayoutDashboard, Sparkles } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const adminLinks = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/reservas', label: 'Reservas', icon: CalendarDays, end: false },
  { to: '/admin/servicios', label: 'Servicios', icon: Sparkles, end: false },
]

/** Navegación interna del panel de administración. */
export function AdminNav() {
  return (
    <nav
      aria-label="Secciones del panel de administración"
      className="inline-flex flex-wrap gap-1.5 rounded-full border border-line bg-white p-1.5 shadow-[0_20px_45px_-32px_rgba(3,15,43,0.5)]"
    >
      {adminLinks.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition ${
              isActive
                ? 'bg-navy text-white shadow-[0_12px_24px_-14px_rgba(3,15,43,0.8)]'
                : 'text-muted hover:bg-mist hover:text-ink'
            }`
          }
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
