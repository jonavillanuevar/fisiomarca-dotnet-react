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
    <footer className="relative overflow-hidden bg-night text-white">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-teal/70 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 left-1/2 h-[30rem] w-[46rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(25,179,166,0.22),transparent_65%)] blur-2xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8 lg:pt-20">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <Logo inverted />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/55">
              Rehabilitación, bienestar y terapia personalizada. Reserva tu sesión y recupérate con
              seguridad.
            </p>
            <div className="mt-6 flex gap-2.5">
              {socialLinks.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${label} de FisioMarca`}
                  className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-white/80 transition duration-300 hover:-translate-y-0.5 hover:border-transparent hover:bg-gradient-to-br hover:from-coral hover:to-ember hover:text-night"
                >
                  <Icon className="h-[18px] w-[18px]" />
                </a>
              ))}
            </div>
          </div>

          <div className="lg:col-span-3">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.22em] text-aqua">Contacto</h2>
            <ul className="mt-5 space-y-4 text-sm text-white/65">
              <li>
                <a
                  href={CLINIC.phoneHref}
                  className="group inline-flex items-center gap-3 transition hover:text-white"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.05] text-aqua ring-1 ring-white/10 transition group-hover:bg-aqua/15">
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
                  className="group inline-flex items-center gap-3 transition hover:text-white"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.05] text-aqua ring-1 ring-white/10 transition group-hover:bg-aqua/15">
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  </span>
                  WhatsApp {CLINIC.whatsappDisplay}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-aqua ring-1 ring-white/10">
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
            <h2 className="text-[11px] font-bold uppercase tracking-[0.22em] text-aqua">
              Navegación
            </h2>
            <ul className="mt-5 space-y-3.5 text-sm text-white/65">
              {navLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="inline-flex items-center gap-2 transition hover:translate-x-0.5 hover:text-white"
                  >
                    <span aria-hidden="true" className="h-px w-3 bg-teal/70" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.22em] text-aqua">
              Ubicación
            </h2>
            <p className="mt-5 flex items-start gap-3 text-sm text-white/65">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-aqua ring-1 ring-white/10">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="pt-1.5">{CLINIC.address}</span>
            </p>
            <a
              href={CLINIC.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-glass btn-sm mt-5"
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
          className="pointer-events-none mt-14 select-none bg-gradient-to-b from-white/[0.09] to-white/[0.01] bg-clip-text text-center text-[16.5vw] font-extrabold leading-[0.78] tracking-[-0.06em] text-transparent lg:text-[12.5rem]"
        >
          FisioMarca
        </p>

        <div className="relative flex flex-col gap-2 border-t border-white/10 py-6 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <p>© {currentYear} FisioMarca. Todos los derechos reservados.</p>
          <p>Fisioterapia y rehabilitación integral en Los Olivos, Lima.</p>
        </div>
      </div>
    </footer>
  )
}
