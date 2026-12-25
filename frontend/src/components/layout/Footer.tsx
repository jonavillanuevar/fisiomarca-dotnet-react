import { Clock3, ExternalLink, MapPin, MessageCircle, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CLINIC, whatsAppUrl, WHATSAPP_GENERAL_MESSAGE } from '../../lib/constants'
import { FacebookIcon, InstagramIcon, TikTokIcon } from '../ui/SocialIcons'
import { Logo } from './Logo'

const socialLinks = [
  { href: CLINIC.instagram, label: 'Instagram', Icon: InstagramIcon },
  { href: CLINIC.facebook, label: 'Facebook', Icon: FacebookIcon },
  { href: CLINIC.tiktok, label: 'TikTok', Icon: TikTokIcon },
]

const currentYear = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo inverted />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/65">
              Rehabilitación, bienestar y terapia personalizada. Reserva tu sesión y recupérate con
              seguridad.
            </p>
            <div className="mt-5 flex gap-2.5">
              {socialLinks.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${label} de FisioMarca`}
                  className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-teal hover:text-ink"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div className="lg:col-span-3">
            <h2 className="text-sm font-bold uppercase tracking-[0.16em] text-teal">Contacto</h2>
            <ul className="mt-4 space-y-3 text-sm text-white/70">
              <li>
                <a
                  href={CLINIC.phoneHref}
                  className="inline-flex items-center gap-3 transition hover:text-white"
                >
                  <Phone className="h-4 w-4 text-teal" aria-hidden="true" />
                  {CLINIC.phoneDisplay}
                </a>
              </li>
              <li>
                <a
                  href={whatsAppUrl(WHATSAPP_GENERAL_MESSAGE)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-3 transition hover:text-white"
                >
                  <MessageCircle className="h-4 w-4 text-teal" aria-hidden="true" />
                  WhatsApp {CLINIC.whatsappDisplay}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
                <span>
                  {CLINIC.schedule}
                  <br />
                  {CLINIC.sessionDuration}
                </span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h2 className="text-sm font-bold uppercase tracking-[0.16em] text-teal">Navegación</h2>
            <ul className="mt-4 space-y-3 text-sm text-white/70">
              <li>
                <Link to="/" className="transition hover:text-white">
                  Inicio
                </Link>
              </li>
              <li>
                <Link to="/servicios" className="transition hover:text-white">
                  Servicios
                </Link>
              </li>
              <li>
                <Link to="/nosotros" className="transition hover:text-white">
                  Nosotros
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="text-sm font-bold uppercase tracking-[0.16em] text-teal">Ubicación</h2>
            <p className="mt-4 flex items-start gap-3 text-sm text-white/70">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
              {CLINIC.address}
            </p>
            <a
              href={CLINIC.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-white transition hover:border-teal hover:text-teal"
            >
              Ver en Google Maps
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {currentYear} FisioMarca. Todos los derechos reservados.</p>
          <p>Fisioterapia y rehabilitación integral en Los Olivos, Lima.</p>
        </div>
      </div>
    </footer>
  )
}
