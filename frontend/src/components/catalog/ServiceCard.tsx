import { ArrowRight, Clock3 } from 'lucide-react'
import { whatsAppUrl } from '../../lib/constants'
import { formatSoles } from '../../lib/format'
import type { ServiceCatalogItem } from '../../types/catalog'
import { ButtonIcon } from '../ui/Button'

interface ServiceCardProps {
  service: ServiceCatalogItem
}

export function ServiceCard({ service }: ServiceCardProps) {
  const bookingMessage = `Hola FisioMarca, quiero reservar una cita para el servicio de ${service.name}.`

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-ink/[0.06] bg-white shadow-[0_18px_40px_-30px_rgba(7,24,38,0.4)] transition duration-500 hover:-translate-y-1.5 hover:border-ocean/25 hover:shadow-[0_36px_70px_-30px_rgba(7,24,38,0.42)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-ink/5">
        {service.imageUrl ? (
          <img
            src={service.imageUrl}
            alt={`${service.name} en FisioMarca`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.07]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-ink/40">
            Sin imagen
          </div>
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-night/60 via-night/5 to-transparent"
        />
        {service.categoryName && (
          <span className="absolute left-4 top-4 rounded-full border border-white/20 bg-night/50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-white backdrop-blur-md">
            {service.categoryName}
          </span>
        )}
        <span className="absolute bottom-4 left-4 rounded-2xl bg-white/95 px-3.5 py-2 shadow-[0_10px_24px_-10px_rgba(7,24,38,0.55)] backdrop-blur">
          <span className="text-lg font-extrabold tracking-[-0.02em] text-ink">
            {formatSoles(service.price)}
          </span>
        </span>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-ink/45">
          <Clock3 className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
          Sesión de 45 minutos
        </p>
        <h3 className="mt-2 text-lg font-extrabold leading-snug tracking-[-0.02em] text-ink sm:text-xl">
          {service.name}
        </h3>
        {service.description && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink/60">
            {service.description}
          </p>
        )}

        <div className="mt-auto pt-6">
          <a
            href={whatsAppUrl(bookingMessage)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Reservar ${service.name} por WhatsApp`}
            className="btn btn-ember btn-sm w-full"
          >
            Reservar
            <ButtonIcon>
              <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
            </ButtonIcon>
          </a>
        </div>
      </div>
    </article>
  )
}
