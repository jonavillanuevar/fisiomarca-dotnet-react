import { Clock3, MapPin, MessageCircle, Phone, Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { getServices } from '../../lib/api'
import { CLINIC, whatsAppUrl } from '../../lib/constants'
import { handleSpotlightMove } from '../../lib/spotlight'
import { useApi } from '../../lib/useApi'
import { Reveal } from '../ui/Reveal'

/**
 * Bloque de contacto: datos de la clínica, formulario que arma un mensaje de WhatsApp
 * (no guarda datos en la web) y mapa de la sede. Se usa en la página /contacto.
 */
export function ContactBlock() {
  const services = useApi((signal) => getServices({}, signal), [])

  const [contact, setContact] = useState({ name: '', phone: '', service: '', message: '' })
  const [contactError, setContactError] = useState<string | null>(null)
  const [contactSent, setContactSent] = useState(false)

  function handleContactSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = contact.name.trim()
    const phone = contact.phone.trim()

    if (!name || !phone) {
      setContactError('Ingresa tu nombre y un teléfono de contacto para poder ayudarte.')
      setContactSent(false)
      return
    }

    setContactError(null)
    const message = [
      `Hola FisioMarca, soy ${name}.`,
      `Mi teléfono es ${phone}.`,
      contact.service ? `Me interesa el servicio de ${contact.service}.` : '',
      contact.message.trim() ? `Detalle: ${contact.message.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' ')

    window.open(whatsAppUrl(message), '_blank', 'noopener,noreferrer')
    setContactSent(true)
  }

  return (
    <section className="bg-white py-24 text-ink lg:py-28">
      <div className="v2-container">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <span className="v2-eyebrow text-electric">
              <span className="h-1.5 w-1.5 rounded-full bg-electric" aria-hidden="true" />
              Atención directa
            </span>
            <h2 className="v2-section-title mt-5">Escríbenos o visítanos.</h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-muted">
              Cuéntanos qué te pasa y te orientamos para elegir el servicio que mejor se adapte a
              tu caso. Te respondemos en horario de atención.
            </p>

            <div className="mt-9 grid gap-5 sm:grid-cols-2">
              <a href={CLINIC.phoneHref} className="group flex items-start gap-3.5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-electric/10 text-electric transition group-hover:bg-electric group-hover:text-white">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-xs font-bold uppercase tracking-[0.12em] text-muted">
                    Teléfono
                  </span>
                  <span className="mt-0.5 block font-bold text-ink">{CLINIC.phoneDisplay}</span>
                </span>
              </a>

              <a
                href={whatsAppUrl('Hola FisioMarca, quiero información sobre sus servicios.')}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-start gap-3.5"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-electric/10 text-electric transition group-hover:bg-electric group-hover:text-white">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-xs font-bold uppercase tracking-[0.12em] text-muted">
                    WhatsApp
                  </span>
                  <span className="mt-0.5 block font-bold text-ink">{CLINIC.whatsappDisplay}</span>
                </span>
              </a>

              <div className="flex items-start gap-3.5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-electric/10 text-electric">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-xs font-bold uppercase tracking-[0.12em] text-muted">
                    Ubicación
                  </span>
                  <span className="mt-0.5 block font-bold text-ink">{CLINIC.address}</span>
                </span>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-electric/10 text-electric">
                  <Clock3 className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-xs font-bold uppercase tracking-[0.12em] text-muted">
                    Horario
                  </span>
                  <span className="mt-0.5 block text-sm font-bold leading-snug text-ink">
                    {CLINIC.schedule}
                  </span>
                </span>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.08} variant="tilt" className="lg:col-span-7">
            <form
              onSubmit={handleContactSubmit}
              noValidate
              aria-label="Formulario de contacto"
              onMouseMove={handleSpotlightMove}
              className="v2-spotlight v2-spotlight-light rounded-[2.2rem] bg-mist p-6 sm:p-8 lg:p-10"
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="v2-label">
                    Nombre completo *
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    className="v2-input"
                    placeholder="Ej.: Ana Pérez"
                    value={contact.name}
                    onChange={(event) => setContact((previous) => ({ ...previous, name: event.target.value }))}
                  />
                </div>

                <div>
                  <label htmlFor="contact-phone" className="v2-label">
                    Teléfono *
                  </label>
                  <input
                    id="contact-phone"
                    name="phone"
                    type="tel"
                    className="v2-input"
                    placeholder="Ej.: 999 888 777"
                    value={contact.phone}
                    onChange={(event) => setContact((previous) => ({ ...previous, phone: event.target.value }))}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="contact-service" className="v2-label">
                    Servicio de interés
                  </label>
                  <select
                    id="contact-service"
                    name="service"
                    className="v2-input"
                    value={contact.service}
                    onChange={(event) => setContact((previous) => ({ ...previous, service: event.target.value }))}
                  >
                    <option value="">Selecciona un servicio</option>
                    {services.data?.map((service) => (
                      <option key={service.id} value={service.name}>
                        {service.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="contact-message" className="v2-label">
                    Cuéntanos brevemente tu caso
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={4}
                    className="v2-input resize-none"
                    placeholder="Ej.: Tengo dolor lumbar desde hace unas semanas…"
                    value={contact.message}
                    onChange={(event) => setContact((previous) => ({ ...previous, message: event.target.value }))}
                  />
                </div>
              </div>

              {contactError && (
                <p role="alert" className="v2-alert v2-alert-danger mt-5">
                  {contactError}
                </p>
              )}
              {contactSent && (
                <p role="status" className="v2-alert v2-alert-success mt-5">
                  Se abrió WhatsApp con tu mensaje listo para enviar. Si no se abrió, escríbenos al{' '}
                  {CLINIC.whatsappDisplay}.
                </p>
              )}

              <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button type="submit" className="v2-btn v2-btn-blue w-full sm:w-auto">
                  Enviar por WhatsApp
                  <Send className="h-4 w-4" aria-hidden="true" />
                </button>
                <p className="text-xs leading-relaxed text-muted">
                  Se abrirá WhatsApp con tu mensaje listo para enviar. No guardamos tus datos en
                  esta web.
                </p>
              </div>
            </form>
          </Reveal>
        </div>

        <Reveal delay={0.05} variant="scale">
          <div className="mt-12 overflow-hidden rounded-[2.2rem] border border-line bg-mist">
            <iframe
              title="Ubicación de FisioMarca en Los Olivos, Lima"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              src="https://www.google.com/maps?q=Los%20Olivos%20Lima%20Peru&z=14&output=embed"
              className="v2-map-frame"
            />
          </div>
        </Reveal>
      </div>
    </section>
  )
}
