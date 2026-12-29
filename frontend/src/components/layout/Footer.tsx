import { ArrowUpRight, MessageCircle, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/auth-context'
import { useCart } from '../../context/cart-context'
import { CLINIC, whatsAppUrl, WHATSAPP_GENERAL_MESSAGE } from '../../lib/constants'
import { Logo } from './Logo'
import { FacebookIcon, InstagramIcon, TikTokIcon } from '../ui/SocialIcons'

const socialLinks = [
  { href: CLINIC.instagram, label: 'Instagram', Icon: InstagramIcon },
  { href: CLINIC.facebook, label: 'Facebook', Icon: FacebookIcon },
  { href: CLINIC.tiktok, label: 'TikTok', Icon: TikTokIcon },
]

const currentYear = new Date().getFullYear()

export function Footer() {
  const { status, user } = useAuth()
  const { count } = useCart()
  const isAuthenticated = status === 'authenticated' && user !== null

  return (
    <footer className="bg-navy-deep text-white">
      <div className="v2-container py-12 lg:py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <Logo />
            <div className="mt-5 flex gap-2.5">
              {socialLinks.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-white/80 transition hover:border-white/40 hover:bg-white hover:text-navy"
                >
                  <Icon className="h-[17px] w-[17px]" />
                </a>
              ))}
            </div>
          </div>

          <div className="lg:col-span-3">
            <p className="v2-eyebrow text-white/60">Contacto</p>
            <ul className="mt-4 space-y-3 text-sm text-white/75">
              <li>
                <a href={CLINIC.phoneHref} className="inline-flex items-center gap-2.5 transition hover:text-white">
                  <Phone className="h-4 w-4 text-electric-soft" aria-hidden="true" />
                  {CLINIC.phoneDisplay}
                </a>
              </li>
              <li>
                <a
                  href={whatsAppUrl(WHATSAPP_GENERAL_MESSAGE)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 transition hover:text-white"
                >
                  <MessageCircle className="h-4 w-4 text-electric-soft" aria-hidden="true" />
                  WhatsApp {CLINIC.whatsappDisplay}
                </a>
              </li>
              <li className="text-white/60">{CLINIC.address}</li>
            </ul>
          </div>

          <div className="lg:col-span-4">
            <p className="v2-eyebrow text-white/60">Navegación</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm text-white/75">
              <li><Link to="/" className="transition hover:text-white">Inicio</Link></li>
              <li><Link to="/nosotros" className="transition hover:text-white">Nosotros</Link></li>
              <li><Link to="/servicios" className="transition hover:text-white">Servicios</Link></li>
              <li><Link to="/contacto" className="transition hover:text-white">Contacto</Link></li>
              {/* Igual que en la barra superior: el carrito solo aparece si hay servicios guardados. */}
              {count > 0 && (
                <li><Link to="/carrito" className="transition hover:text-white">Carrito</Link></li>
              )}
              {isAuthenticated && user ? (
                user.role === 'Admin' ? (
                  <li><Link to="/admin" className="transition hover:text-white">Dashboard</Link></li>
                ) : (
                  <>
                    <li><Link to="/mis-reservas" className="transition hover:text-white">Mis reservas</Link></li>
                    <li><Link to="/mi-cuenta" className="transition hover:text-white">Mi Panel</Link></li>
                  </>
                )
              ) : (
                <>
                  <li><Link to="/login" className="transition hover:text-white">Iniciar sesión</Link></li>
                  <li><Link to="/registro" className="transition hover:text-white">Crear cuenta</Link></li>
                </>
              )}
            </ul>
          </div>
        </div>

        {/* En escritorio se reserva espacio a la derecha para que el botón flotante de WhatsApp no tape el crédito. */}
        <div className="mt-10 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between sm:pr-14">
          <p>© {currentYear} FisioMarca. Todos los derechos reservados.</p>
          <a
            href="https://github.com/jonavillanuevar/fisiomarca-dotnet-react"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold transition hover:text-white"
          >
            Desarrollado por Jonathan Villanueva
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  )
}
