import {
  ArrowUpRight,
  CalendarDays,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  ShoppingBag,
  UserRound,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/auth-context'
import { useCart } from '../../context/cart-context'
import { Logo } from './Logo'

const publicLinks = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/nosotros', label: 'Nosotros', end: false },
  { to: '/servicios', label: 'Servicios', end: false },
  { to: '/contacto', label: 'Contacto', end: false },
]

export function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const { status, user, logout } = useAuth()
  const { count } = useCart()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const isAuthenticated = status === 'authenticated' && user !== null
  // En la portada el hero ya tiene "Reservar cita": no se repite en la barra superior.
  // En el resto de páginas públicas se mantiene el acceso rápido.
  const showBookingCta = pathname !== '/'

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 18)
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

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

  const closeMenu = () => setOpen(false)
  const solid = scrolled || open

  const desktopLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-3.5 py-2 text-[0.82rem] font-semibold transition-colors ${
      isActive ? 'bg-white/10 text-white' : 'text-white/70 hover:text-white'
    }`

  return (
    <header className="fixed inset-x-0 top-0 z-50 pt-3 sm:pt-4">
      <div className="v2-container">
        <nav
          aria-label="Navegación principal"
          className={`flex h-16 items-center justify-between gap-3 rounded-full border px-3 transition-all duration-300 sm:px-4 ${
            solid
              ? 'border-white/10 bg-navy/90 shadow-[0_22px_55px_-24px_rgba(3,15,43,0.95)] backdrop-blur-xl'
              : 'border-transparent bg-transparent'
          }`}
        >
          <Logo onClick={closeMenu} />

          <div className="hidden items-center gap-0.5 lg:flex">
            {publicLinks.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={desktopLinkClass}>
                {link.label}
              </NavLink>
            ))}
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            {/* El carrito solo aparece cuando hay servicios guardados. */}
            {count > 0 && (
              <Link
                to="/carrito"
                aria-label={`Carrito de servicios (${count})`}
                className="relative inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-2 text-[0.8rem] font-semibold text-white transition hover:border-white/35 hover:bg-white/10"
              >
                <ShoppingBag className="h-4 w-4 text-electric-soft" aria-hidden="true" />
                Carrito
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-electric px-1.5 text-[11px] font-extrabold text-white">
                  {count}
                </span>
              </Link>
            )}

            {isAuthenticated && user ? (
              <>
                {user.role !== 'Admin' && (
                  <NavLink
                    to="/mis-reservas"
                    className={({ isActive }) =>
                      `inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[0.8rem] font-semibold transition ${
                        isActive ? 'bg-white/10 text-white' : 'text-white/70 hover:text-white'
                      }`
                    }
                  >
                    <CalendarDays className="h-3.5 w-3.5 text-electric-soft" aria-hidden="true" />
                    Mis reservas
                  </NavLink>
                )}
                <Link
                  to={user.role === 'Admin' ? '/admin' : '/mi-cuenta'}
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-2 text-[0.8rem] font-semibold text-white transition hover:border-white/35 hover:bg-white/10"
                >
                  {user.role === 'Admin' ? (
                    <LayoutDashboard className="h-3.5 w-3.5 text-electric-soft" aria-hidden="true" />
                  ) : (
                    <UserRound className="h-3.5 w-3.5 text-electric-soft" aria-hidden="true" />
                  )}
                  {user.role === 'Admin' ? 'Dashboard' : 'Mi Panel'}
                </Link>
                <span
                  className="hidden max-w-[8.5rem] truncate px-1 text-[0.8rem] font-semibold text-white/75 xl:block"
                  title={user.fullName}
                >
                  Hola, {user.fullName}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Cerrar sesión"
                  title="Cerrar sesión"
                  className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-white/80 transition hover:border-white/35 hover:text-white"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
                {showBookingCta && (
                  <Link to="/servicios" className="v2-btn v2-btn-white v2-btn-sm">
                    Reservar cita
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-[0.82rem] font-semibold text-white backdrop-blur-sm transition hover:border-white/45 hover:bg-white/15"
                >
                  <LogIn className="h-3.5 w-3.5 text-electric-soft" aria-hidden="true" />
                  Iniciar sesión
                </Link>
                {showBookingCta && (
                  <Link to="/servicios" className="v2-btn v2-btn-white v2-btn-sm">
                    Reservar cita
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            {count > 0 && (
              <Link
                to="/carrito"
                aria-label={`Carrito de servicios (${count})`}
                className="relative grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-white/[0.06] text-white transition hover:bg-white/15"
              >
                <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
                <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-electric px-1.5 text-[10px] font-extrabold text-white">
                  {count}
                </span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-controls="menu-movil"
              aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
              className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-white/[0.06] text-white transition hover:bg-white/15"
            >
              {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </nav>

        {open && (
          <div
            id="menu-movil"
            className="mt-2 rounded-[1.8rem] border border-white/10 bg-navy p-4 text-white shadow-[0_25px_60px_-20px_rgba(3,15,43,0.95)] lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {publicLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-2xl px-4 py-3 text-base font-bold transition ${
                      isActive ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/[0.06] hover:text-white'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              {count > 0 && (
                <Link
                  to="/carrito"
                  onClick={closeMenu}
                  className="flex items-center justify-between rounded-2xl px-4 py-3 text-base font-bold text-white/70 transition hover:bg-white/[0.06] hover:text-white"
                >
                  <span className="flex items-center gap-2.5">
                    <ShoppingBag className="h-4 w-4 text-electric-soft" aria-hidden="true" />
                    Carrito
                  </span>
                  <span className="grid h-6 min-w-6 place-items-center rounded-full bg-electric px-1.5 text-xs font-extrabold text-white">
                    {count}
                  </span>
                </Link>
              )}
            </div>

            <div className="mt-4 border-t border-white/10 pt-4">
              {isAuthenticated && user ? (
                <div className="flex flex-col gap-2.5">
                  {user.role !== 'Admin' && (
                    <Link
                      to="/mis-reservas"
                      onClick={closeMenu}
                      className="flex items-center gap-2.5 rounded-2xl bg-white/[0.07] px-4 py-3 text-sm font-bold text-white"
                    >
                      <CalendarDays className="h-4 w-4 text-electric-soft" aria-hidden="true" />
                      Mis reservas
                    </Link>
                  )}
                  <Link
                    to={user.role === 'Admin' ? '/admin' : '/mi-cuenta'}
                    onClick={closeMenu}
                    className="flex items-center justify-between rounded-2xl bg-white/[0.07] px-4 py-3 text-sm font-bold text-white"
                  >
                    <span className="flex items-center gap-2.5">
                      {user.role === 'Admin' ? (
                        <LayoutDashboard className="h-4 w-4 text-electric-soft" aria-hidden="true" />
                      ) : (
                        <UserRound className="h-4 w-4 text-electric-soft" aria-hidden="true" />
                      )}
                      {user.role === 'Admin' ? 'Dashboard' : 'Mi Panel'}
                    </span>
                    <span className="truncate text-xs font-semibold text-white/60">{user.fullName}</span>
                  </Link>
                  {showBookingCta && (
                    <Link to="/servicios" onClick={closeMenu} className="v2-btn v2-btn-blue w-full">
                      Reservar cita
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold text-white/70 transition hover:text-white"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Cerrar sesión
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {showBookingCta && (
                    <Link to="/servicios" onClick={closeMenu} className="v2-btn v2-btn-white w-full">
                      Reservar cita
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                  <Link to="/login" onClick={closeMenu} className="v2-btn v2-btn-outline-light w-full">
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    Iniciar sesión
                  </Link>
                  <Link
                    to="/registro"
                    onClick={closeMenu}
                    className="py-2 text-center text-sm font-semibold text-white/65 transition hover:text-white"
                  >
                    Crear cuenta
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
