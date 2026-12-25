import { LogIn, LogOut, Menu, UserRound, LayoutDashboard, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/auth-context'
import { homePathForRole } from '../../lib/auth'
import { Logo } from './Logo'

const publicLinks = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/nosotros', label: 'Nosotros', end: false },
  { to: '/servicios', label: 'Servicios', end: false },
]

export function Navbar() {
  const [open, setOpen] = useState(false)
  const { status, user, logout } = useAuth()
  const navigate = useNavigate()
  const isAuthenticated = status === 'authenticated' && user !== null

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open])

  async function handleLogout() {
    setOpen(false)
    navigate('/', { replace: true })
    await logout()
  }

  return (
    <header className="fm-header">
      <nav className="navbar" aria-label="Navegación principal">
        <div className="fm-container navbar-inner">
          <Logo onClick={() => setOpen(false)} />

          <button
            type="button"
            className="fm-nav-toggle"
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>

          <div className="fm-nav-desktop">
            {publicLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                {link.label}
              </NavLink>
            ))}

            {isAuthenticated && user ? (
              <>
                {user.role === 'Admin' ? (
                  <NavLink
                    to="/admin"
                    className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                  >
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    Dashboard
                  </NavLink>
                ) : (
                  <NavLink
                    to="/mi-cuenta"
                    className={({ isActive }) => `nav-link fm-nav-pill${isActive ? ' active' : ''}`}
                  >
                    <UserRound className="h-4 w-4" aria-hidden="true" />
                    Mi Panel
                  </NavLink>
                )}

                <span className="fm-nav-hello" title={user.fullName}>
                  Hola, <strong>{user.fullName}</strong>
                </span>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="logout-icon-btn"
                  aria-label="Cerrar sesión"
                  title="Cerrar sesión"
                >
                  <LogOut className="h-[22px] w-[22px]" aria-hidden="true" />
                </button>
              </>
            ) : (
              <NavLink
                to="/login"
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Iniciar sesión
              </NavLink>
            )}
          </div>
        </div>
      </nav>

      {open && (
        <div id="menu-movil" className="fm-mobile-panel">
          <div className="fm-container flex flex-col gap-1">
            {publicLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                {link.label}
              </NavLink>
            ))}

            {isAuthenticated && user ? (
              <>
                <NavLink
                  to={homePathForRole(user.role)}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                >
                  {user.role === 'Admin' ? 'Dashboard' : 'Mi Panel'}
                </NavLink>
                <span className="fm-nav-hello px-3">Hola, <strong>{user.fullName}</strong></span>
                <button type="button" onClick={handleLogout} className="nav-link fm-mobile-logout">
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Cerrar sesión
                </button>
              </>
            ) : (
              <>
                <NavLink
                  to="/login"
                  onClick={() => setOpen(false)}
                  className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                >
                  Iniciar sesión
                </NavLink>
                <Link to="/registro" onClick={() => setOpen(false)} className="nav-link">
                  Crear cuenta
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
