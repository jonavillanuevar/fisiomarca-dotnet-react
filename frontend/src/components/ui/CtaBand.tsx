import { ArrowRight, MessageCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { whatsAppUrl, WHATSAPP_GENERAL_MESSAGE } from '../../lib/constants'
import { Reveal } from './Reveal'

interface CtaBandProps {
  title?: string
  description?: string
}

/** Banda de llamada a la acción reutilizable al final de las páginas públicas. */
export function CtaBand({
  title = '¿Listo para dar el siguiente paso?',
  description = 'Elige el servicio que necesitas y reserva tu cita. Estamos para acompañarte en tu recuperación.',
}: CtaBandProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <Reveal>
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-primary via-primary to-teal px-6 py-14 text-center shadow-xl shadow-primary/20 sm:px-12 lg:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-ink/15 blur-2xl"
          />

          <div className="relative mx-auto max-w-2xl">
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {title}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-white/80 sm:text-lg">
              {description}
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              {/* En la porción 3 este botón llevará al flujo de reserva. */}
              <Link
                to="/servicios"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-primary shadow-lg shadow-ink/10 transition hover:-translate-y-0.5 sm:text-base"
              >
                Reservar cita
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href={whatsAppUrl(WHATSAPP_GENERAL_MESSAGE)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/40 px-6 py-3.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-white/10 sm:text-base"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Escríbenos por WhatsApp
              </a>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
