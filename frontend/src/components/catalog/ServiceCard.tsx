import { Clock3, MessageCircle } from 'lucide-react'
import { whatsAppUrl } from '../../lib/constants'
import { formatSoles } from '../../lib/format'
import type { ServiceCatalogItem } from '../../types/catalog'

interface ServiceCardProps {
  service: ServiceCatalogItem
}

export function ServiceCard({ service }: ServiceCardProps) {
  const bookingMessage = `Hola FisioMarca, quiero reservar una cita para el servicio de ${service.name}.`

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-ink/5 bg-white shadow-sm shadow-ink/5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-ink/10">
      <div className="relative aspect-[4/3] overflow-hidden bg-ink/5">
        {service.imageUrl ? (
          <img
            src={service.imageUrl}
            alt={`${service.name} en FisioMarca`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-ink/40">
            Sin imagen
          </div>
        )}
        {service.categoryName && (
          <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-primary shadow-sm backdrop-blur">
            {service.categoryName}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="text-lg font-bold tracking-tight text-ink">{service.name}</h3>
        {service.description && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink/65">
            {service.description}
          </p>
        )}

        <div className="mt-5 flex items-end justify-between gap-4 border-t border-ink/5 pt-4">
          <div>
            <p className="text-xl font-extrabold tracking-tight text-ink">
              {formatSoles(service.price)}
            </p>
            <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-ink/55">
              <Clock3 className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
              45 min
            </p>
          </div>
          <a
            href={whatsAppUrl(bookingMessage)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Reservar ${service.name} por WhatsApp`}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Reservar
          </a>
        </div>
      </div>
    </article>
  )
}
