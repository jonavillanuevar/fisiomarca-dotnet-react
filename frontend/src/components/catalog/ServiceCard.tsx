import { ArrowRight, Clock3 } from 'lucide-react'
import { whatsAppUrl } from '../../lib/constants'
import { formatSoles } from '../../lib/format'
import type { ServiceCatalogItem } from '../../types/catalog'
import { ButtonIcon } from '../ui/Button'

interface ServiceCardProps {
  service: ServiceCatalogItem
}

export function ServiceCard({ service }: ServiceCardProps) {
  const bookingMessage = `Hola Temple, quiero reservar una cita para el servicio de ${service.name}.`

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[3px] border border-ink/15 bg-white transition duration-300 hover:-translate-y-1 hover:border-ink/55">
      <div className="relative aspect-[4/3] overflow-hidden border-b border-ink/10 bg-ink/5">
        {service.imageUrl ? (
          <img
            src={service.imageUrl}
            alt={`${service.name} en Temple`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover grayscale transition duration-500 ease-out group-hover:scale-[1.04] group-hover:grayscale-0"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-ink/40">
            Sin imagen
          </div>
        )}
        {service.categoryName && (
          <span className="absolute left-3 top-3 rounded-[2px] border border-paper/20 bg-ink px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-aqua">
            {service.categoryName}
          </span>
        )}
        <span className="absolute bottom-3 left-3 rounded-[2px] bg-paper px-3 py-1.5 shadow-[3px_3px_0_0_#07131C]">
          <span className="font-display text-lg font-extrabold tracking-[-0.02em] text-ink">
            {formatSoles(service.price)}
          </span>
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink/55">
          <Clock3 className="h-3.5 w-3.5 text-ink" aria-hidden="true" />
          Sesión de 45 minutos
        </p>
        <h3 className="mt-2.5 font-display text-lg font-extrabold uppercase leading-[1.05] tracking-[-0.02em] text-ink [font-stretch:94%] sm:text-xl">
          {service.name}
        </h3>
        {service.description && (
          <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-ink/65">
            {service.description}
          </p>
        )}

        <div className="mt-auto pt-6">
          <a
            href={whatsAppUrl(bookingMessage)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Reservar ${service.name} por WhatsApp`}
            className="btn btn-primary btn-sm w-full"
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
