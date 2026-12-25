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
      <em className="not-italic text-aqua">siguiente paso</em>?
    </>
  ),
  description = 'Elige el servicio que necesitas y reserva tu cita. Estamos para acompañarte en tu recuperación.',
}: CtaBandProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <Reveal>
        <div className="relative isolate overflow-hidden rounded-[3px] border border-paper/15 bg-ink px-6 py-16 text-center text-paper sm:px-12 lg:py-20">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="bg-grid-dark absolute inset-0" />
            <div className="absolute -right-8 -top-8 h-28 w-28 bg-aqua/15" />
            <div className="absolute -bottom-12 -left-6 h-24 w-24 border border-aqua/40" />
            <div className="absolute bottom-8 right-12 hidden h-10 w-10 bg-aqua lg:block" />
          </div>

          <div className="relative mx-auto max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-[2px] border border-paper/20 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-aqua">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Da el siguiente paso
            </span>
            <h2 className="mt-6 font-display text-3xl font-extrabold uppercase leading-[0.95] tracking-[-0.04em] text-paper [font-stretch:84%] sm:text-5xl">
              {title}
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-paper/65 sm:text-base">
              {description}
            </p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              {/* En la porción 3 este botón llevará al flujo de reserva. */}
              <Link to="/servicios" className="btn btn-primary btn-lg w-full sm:w-auto">
                Reservar cita
                <ButtonIcon>
                  <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                </ButtonIcon>
              </Link>
              <a
                href={whatsAppUrl(WHATSAPP_GENERAL_MESSAGE)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-on-dark btn-lg w-full sm:w-auto"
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
