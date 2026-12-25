import {
  ArrowRight,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageCircle,
  Phone,
  UserPlus,
  UserRound,
  X,
} from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/auth-context'
import { homePathForRole, roleLabel } from '../../lib/auth'
import { CLINIC, whatsAppUrl, WHATSAPP_GENERAL_MESSAGE } from '../../lib/constants'
import { ButtonIcon } from '../ui/Button'
import { Logo } from './Logo'

const links = [
  { to: '/', label: 'Inicio' },
  { to: '/servicios', label: 'Servicios' },
  { to: '/nosotros', label: 'Nosotros' },
]

export function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const reduceMotion = useReducedMotion()
  const { status, user, logout } = useAuth()
  const navigate = useNavigate()
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 160, damping: 30, restDelta: 0.001 })
  const isAuthenticated = status === 'authenticated' && user !== null

  const closeMenu = () => setOpen(false)

  async function handleLogout() {
    closeMenu()
    // Navega primero para que la ruta protegida actual no compita con la redirección a /login.
    navigate('/', { replace: true })
    await logout()
  }

  // La barra es transparente sobre la portada oscura y se vuelve tinta sólida al hacer scroll.
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24)
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Permite cerrar el menú móvil con la tecla Escape.
  useEffect(() => {
    if (!open) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open])

  const desktopLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative px-3.5 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors ${
      isActive ? 'text-paper' : 'text-paper/55 hover:text-paper'
    }`

  return (
    <header
      data-surface="dark"
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-300 ${
        scrolled || open ? 'border-paper/15 bg-ink' : 'border-transparent bg-transparent'
      }`}
    >
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between px-4 sm:px-6 lg:h-20 lg:px-8">
        <Logo inverted />

        <nav aria-label="Navegación principal" className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === '/'} className={desktopLinkClass}>
              {({ isActive }) => (
                <>
                  {link.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3.5 -bottom-0.5 h-[2px] bg-aqua"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          {isAuthenticated && user ? (
            <>
              <Link
                to={homePathForRole(user.role)}
                className="hidden items-center gap-2 rounded-[2px] border border-paper/20 px-3 py-2 text-sm font-semibold text-paper transition hover:border-aqua hover:text-aqua md:inline-flex"
              >
                {user.role === 'Admin' ? (
                  <LayoutDashboard className="h-4 w-4 text-aqua" aria-hidden="true" />
                ) : (
                  <UserRound className="h-4 w-4 text-aqua" aria-hidden="true" />
                )}
                <span className="max-w-[9rem] truncate xl:max-w-[14rem]" title={user.fullName}>
                  {user.fullName}
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
                className="hidden h-10 w-10 place-items-center rounded-[2px] border border-paper/20 text-paper transition hover:border-aqua hover:text-aqua md:grid"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>

              <Link to="/servicios" className="btn btn-primary btn-sm hidden lg:inline-flex">
                Reservar cita
                <ButtonIcon>
                  <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                </ButtonIcon>
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden items-center gap-2 rounded-[2px] px-3 py-2 text-sm font-semibold text-paper/75 transition hover:text-aqua sm:inline-flex"
              >
                <UserRound className="h-4 w-4 text-aqua" aria-hidden="true" />
                Ingresar
              </Link>

              {/* En la porción 3 este botón llevará al flujo de reserva. */}
              <Link to="/servicios" className="btn btn-primary btn-sm hidden sm:inline-flex">
                Reservar cita
                <ButtonIcon>
                  <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                </ButtonIcon>
              </Link>
            </>
          )}

          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-[2px] border border-paper/20 text-paper transition hover:border-aqua hover:text-aqua md:hidden"
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Barra de progreso de lectura. */}
      <motion.span
        aria-hidden="true"
        style={{ scaleX: progress, opacity: scrolled ? 1 : 0 }}
        className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-aqua transition-opacity duration-300"
      />

      <AnimatePresence>
        {open && (
          <motion.nav
            id="menu-movil"
            aria-label="Navegación móvil"
            className="absolute inset-x-0 top-full overflow-hidden border-y border-paper/15 bg-ink md:hidden"
            initial={reduceMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 pb-7 pt-4 sm:px-6">
              {links.map((link, index) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-[2px] border-l-2 px-4 py-3.5 text-2xl font-extrabold uppercase tracking-[-0.03em] transition-colors ${
                      isActive
                        ? 'border-aqua bg-paper/[0.06] text-paper'
                        : 'border-transparent text-paper/60 hover:border-paper/30 hover:text-paper'
                    }`
                  }
                >
                  <span className="flex items-baseline gap-3">
                    <span className="font-mono text-xs font-semibold tracking-[0.1em] text-aqua">
                      0{index + 1}
                    </span>
                    {link.label}
                  </span>
                  <ArrowRight className="h-5 w-5 text-paper/40" aria-hidden="true" />
                </NavLink>
              ))}

              <Link to="/servicios" onClick={closeMenu} className="btn btn-primary btn-lg mt-4 w-full">
                Reservar cita
                <ButtonIcon>
                  <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                </ButtonIcon>
              </Link>

              {isAuthenticated && user ? (
                <div className="mt-5 border-t border-paper/15 pt-5">
                  <div className="flex items-center gap-3 rounded-[2px] bg-paper/[0.06] px-4 py-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[2px] bg-aqua text-ink">
                      {user.role === 'Admin' ? (
                        <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <UserRound className="h-5 w-5" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-paper">{user.fullName}</p>
                      <p className="truncate font-mono text-[10px] text-paper/55">
                        {roleLabel(user.role)} · {user.email}
                      </p>
                    </div>
                  </div>

                  <Link
                    to={homePathForRole(user.role)}
                    onClick={closeMenu}
                    className="mt-3 flex items-center justify-between rounded-[2px] border border-paper/20 px-4 py-3 text-sm font-bold text-paper transition hover:border-aqua hover:text-aqua"
                  >
                    {user.role === 'Admin' ? 'Ir al panel' : 'Ir a mi cuenta'}
                    <ArrowRight className="h-4 w-4 text-aqua" aria-hidden="true" />
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-[2px] px-4 py-3 text-sm font-semibold text-paper/65 transition hover:text-paper"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Cerrar sesión
                  </button>
                </div>
              ) : (
                <div className="mt-5 flex flex-col gap-2.5 border-t border-paper/15 pt-5 sm:grid sm:grid-cols-2">
                  <Link
                    to="/login"
                    onClick={closeMenu}
                    className="btn btn-on-dark btn-sm btn-icon-left w-full justify-center"
                  >
                    <ButtonIcon>
                      <LogIn className="h-4 w-4" />
                    </ButtonIcon>
                    Ingresar
                  </Link>
                  <Link
                    to="/registro"
                    onClick={closeMenu}
                    className="btn btn-outline btn-sm btn-icon-left w-full justify-center"
                  >
                    <ButtonIcon>
                      <UserPlus className="h-4 w-4" />
                    </ButtonIcon>
                    Crear cuenta
                  </Link>
                </div>
              )}

              <div className="mt-5 flex flex-col gap-2.5 border-t border-paper/15 pt-5 font-mono text-[11px] font-medium text-paper/65">
                <a
                  href={CLINIC.phoneHref}
                  className="inline-flex items-center gap-2.5 transition hover:text-paper"
                >
                  <Phone className="h-4 w-4 text-aqua" aria-hidden="true" />
                  {CLINIC.phoneDisplay}
                </a>
                <a
                  href={whatsAppUrl(WHATSAPP_GENERAL_MESSAGE)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 transition hover:text-paper"
                >
                  <MessageCircle className="h-4 w-4 text-aqua" aria-hidden="true" />
                  WhatsApp {CLINIC.whatsappDisplay}
                </a>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
