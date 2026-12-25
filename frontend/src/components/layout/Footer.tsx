import { MessageCircle, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CLINIC, whatsAppUrl, WHATSAPP_GENERAL_MESSAGE } from '../../lib/constants'
import { FacebookIcon, InstagramIcon, TikTokIcon } from '../ui/SocialIcons'

const socialLinks = [
  { href: CLINIC.instagram, label: 'Instagram', Icon: InstagramIcon },
  { href: CLINIC.facebook, label: 'Facebook', Icon: FacebookIcon },
  { href: CLINIC.tiktok, label: 'TikTok', Icon: TikTokIcon },
]

const currentYear = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="fm-footer">
      <div className="fm-container fm-footer-inner">
        <div className="fm-footer-grid">
          {/* Columna 1: marca y contacto */}
          <div>
            <div className="fm-footer-col">
              <div className="fm-footer-brand">FisioMarca</div>
              <p className="fm-footer-text">
                Rehabilitación, bienestar y terapia personalizada.
                <br />
                Reserva tu sesión y recupérate con seguridad.
              </p>
              <div className="fm-footer-title">Contáctanos</div>
              <div className="fm-contact">
                <a className="fm-contact-item" href={CLINIC.phoneHref} aria-label="Llamar a FisioMarca">
                  <span className="fm-ic" aria-hidden="true">
                    <Phone />
                  </span>
                  <span className="fm-contact-text">{CLINIC.phoneDisplay}</span>
                </a>
                <a
                  className="fm-contact-item"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={whatsAppUrl(WHATSAPP_GENERAL_MESSAGE)}
                  aria-label="Escribir por WhatsApp"
                >
                  <span className="fm-ic" aria-hidden="true">
                    <MessageCircle />
                  </span>
                  <span className="fm-contact-text">WhatsApp</span>
                  <span className="fm-arrow" aria-hidden="true">
                    →
                  </span>
                </a>
              </div>
            </div>
          </div>

          {/* Columna 2: redes y enlaces */}
          <div>
            <div className="fm-footer-col fm-mid">
              <div className="fm-footer-title">Síguenos</div>
              <div className="fm-footer-social">
                {socialLinks.map(({ href, label, Icon }) => (
                  <a
                    key={label}
                    className="fm-social-btn"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={href}
                    aria-label={label}
                  >
                    <Icon />
                  </a>
                ))}
              </div>
              <div className="fm-mini-links">
                <Link to="/">Inicio</Link>
                <span className="fm-dot">•</span>
                <Link to="/servicios">Servicios</Link>
                <span className="fm-dot">•</span>
                <Link to="/nosotros">Nosotros</Link>
              </div>
            </div>
          </div>

          {/* Columna 3: mapa */}
          <div>
            <div className="fm-footer-col">
              <div className="fm-mapcard">
                <div className="fm-maphead">
                  <div className="fm-footer-title m-0">Ubicación</div>
                  <a
                    className="fm-maplink"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={CLINIC.mapsUrl}
                    aria-label="Ver en Google Maps"
                  >
                    Ver en Google Maps →
                  </a>
                </div>
                <div className="fm-mapratio">
                  <iframe
                    title="Mapa FisioMarca"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    src="https://www.google.com/maps?q=Los%20Olivos%20Lima%20Peru&z=14&output=embed"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="fm-hr" />
        <div className="fm-bottom">
          <div>© {currentYear} FisioMarca. Todos los derechos reservados.</div>
        </div>
      </div>
    </footer>
  )
}
