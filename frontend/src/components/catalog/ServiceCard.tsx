import { whatsAppUrl } from '../../lib/constants'
import type { ServiceCatalogItem } from '../../types/catalog'

interface ServiceCardProps {
  service: ServiceCatalogItem
}

export function ServiceCard({ service }: ServiceCardProps) {
  const bookingMessage = `Hola FisioMarca, quiero reservar una cita para el servicio de ${service.name}.`

  return (
    <article className="svc-card">
      <div className="svc-imgwrap">
        {service.imageUrl ? (
          <img
            className="svc-img"
            src={service.imageUrl}
            alt={service.name}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="svc-img flex items-center justify-center bg-[#e6eefb] text-sm text-[#64748b]">
            Sin imagen
          </div>
        )}
        {service.categoryName && <span className="svc-chip">{service.categoryName}</span>}
      </div>

      <div className="svc-body">
        <h3 className="svc-name">{service.name}</h3>
        <p className="svc-desc">
          {service.description ?? 'Tratamiento fisioterapéutico especializado.'}
        </p>

        <div className="svc-bottom">
          <div className="svc-price">S/ {service.price.toFixed(2)}</div>
          <a
            className="btn btn-primary svc-btn"
            href={whatsAppUrl(bookingMessage)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Reservar ${service.name} por WhatsApp`}
          >
            Reservar sesión
          </a>
        </div>
      </div>
    </article>
  )
}
