import { Clock3, ExternalLink, MapPin, MessageCircle, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CLINIC, whatsAppUrl, WHATSAPP_GENERAL_MESSAGE } from '../../lib/constants'
import { ButtonIcon } from '../ui/Button'
import { FacebookIcon, InstagramIcon, TikTokIcon } from '../ui/SocialIcons'
import { Logo } from './Logo'

const socialLinks = [
  { href: CLINIC.instagram, label: 'Instagram', Icon: InstagramIcon },
  { href: CLINIC.facebook, label: 'Facebook', Icon: FacebookIcon },
  { href: CLINIC.tiktok, label: 'TikTok', Icon: TikTokIcon },
]

const navLinks = [
  { to: '/', label: 'Inicio' },
  { to: '/servicios', label: 'Servicios' },
  { to: '/nosotros', label: 'Nosotros' },
]

const currentYear = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-ink text-paper">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px] bg-aqua" />
      <div aria-hidden="true" className="bg-grid-dark pointer-events-none absolute inset-0" />

      <div className="relative mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8 lg:pt-20">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <Logo inverted />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-paper/60">
              Rehabilitación, bienestar y terapia personalizada. Reserva tu sesión y recupérate con
              seguridad.
            </p>
            <div className="mt-6 flex gap-2">
              {socialLinks.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${label} de Temple`}
                  className="grid h-10 w-10 place-items-center rounded-[2px] border border-paper/20 text-paper/80 transition duration-200 hover:border-aqua hover:bg-aqua hover:text-ink"
                >
                  <Icon className="h-[18px] w-[18px]" />
                </a>
              ))}
            </div>
          </div>

          <div className="lg:col-span-3">
            <h2 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-aqua">
              Contacto
            </h2>
            <ul className="mt-5 space-y-4 text-sm text-paper/65">
              <li>
                <a
                  href={CLINIC.phoneHref}
                  className="group inline-flex items-center gap-3 transition hover:text-paper"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-[2px] border border-paper/15 text-aqua transition group-hover:border-aqua">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {CLINIC.phoneDisplay}
                </a>
              </li>
              <li>
                <a
                  href={whatsAppUrl(WHATSAPP_GENERAL_MESSAGE)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-3 transition hover:text-paper"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-[2px] border border-paper/15 text-aqua transition group-hover:border-aqua">
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  </span>
                  WhatsApp {CLINIC.whatsappDisplay}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[2px] border border-paper/15 text-aqua">
                  <Clock3 className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="pt-1.5">
                  {CLINIC.schedule}
                  <br />
                  {CLINIC.sessionDuration}
                </span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h2 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-aqua">
              Navegación
            </h2>
            <ul className="mt-5 space-y-3.5 text-sm text-paper/65">
              {navLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="inline-flex items-center gap-2 transition hover:text-paper"
                  >
                    <span aria-hidden="true" className="h-px w-3 bg-aqua" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-aqua">
              Ubicación
            </h2>
            <p className="mt-5 flex items-start gap-3 text-sm text-paper/65">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[2px] border border-paper/15 text-aqua">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="pt-1.5">{CLINIC.address}</span>
            </p>
            <a
              href={CLINIC.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-on-dark btn-sm mt-5"
            >
              Ver en Google Maps
              <ButtonIcon>
                <ExternalLink className="h-4 w-4" />
              </ButtonIcon>
            </a>
          </div>
        </div>

        {/* Marca de agua tipográfica: el pie "grande" editorial. */}
        <p
          aria-hidden="true"
          className="pointer-events-none relative mt-14 select-none text-center font-display text-[16.5vw] font-extrabold uppercase leading-[0.78] tracking-[-0.055em] text-paper/[0.07] [font-stretch:118%] lg:text-[12.5rem]"
        >
          Temple
        </p>

        <div className="relative flex flex-col gap-2 border-t border-paper/15 py-6 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-paper/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {currentYear} Temple. Todos los derechos reservados.</p>
          <p>Fisioterapia y rehabilitación · Los Olivos, Lima.</p>
        </div>
      </div>
    </footer>
  )
}
