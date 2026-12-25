import { ArrowRight, MessageCircle, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { whatsAppUrl, WHATSAPP_GENERAL_MESSAGE } from '../../lib/constants'
import { ButtonIcon } from './Button'
import { Reveal } from './Reveal'

interface CtaBandProps {
  title?: ReactNode
  description?: string
}

/** Banda de llamada a la acción reutilizable al final de las páginas públicas. */
export function CtaBand({
  title = (
    <>
      ¿Listo para dar el{' '}
      <em className="font-display font-normal italic text-accent-light">siguiente paso</em>?
    </>
  ),
  description = 'Elige el servicio que necesitas y reserva tu cita. Estamos para acompañarte en tu recuperación.',
}: CtaBandProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <Reveal>
        <div className="relative isolate overflow-hidden rounded-[2.5rem] bg-night px-6 py-16 text-center text-white shadow-[0_50px_100px_-50px_rgba(4,16,26,0.9)] sm:px-12 lg:py-20">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -left-24 -top-24 h-96 w-96 animate-aurora rounded-full bg-[radial-gradient(circle_at_center,rgba(25,179,166,0.45),transparent_65%)] blur-2xl" />
            <div className="absolute -bottom-28 -right-20 h-96 w-96 animate-aurora rounded-full bg-[radial-gradient(circle_at_center,rgba(255,122,89,0.35),transparent_65%)] blur-2xl [animation-delay:-7s]" />
            <div className="bg-grid-fade absolute inset-0" />
          </div>

          <div className="relative mx-auto max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-aqua">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Da el siguiente paso
            </span>
            <h2 className="mt-6 text-3xl font-extrabold leading-[1.04] tracking-[-0.035em] sm:text-5xl">
              {title}
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/65 sm:text-lg">
              {description}
            </p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              {/* En la porción 3 este botón llevará al flujo de reserva. */}
              <Link to="/servicios" className="btn btn-ember btn-lg w-full sm:w-auto">
                Reservar cita
                <ButtonIcon>
                  <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                </ButtonIcon>
              </Link>
              <a
                href={whatsAppUrl(WHATSAPP_GENERAL_MESSAGE)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-glass btn-lg w-full sm:w-auto"
              >
                <ButtonIcon>
                  <MessageCircle className="h-4 w-4" />
                </ButtonIcon>
                Escríbenos por WhatsApp
              </a>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
