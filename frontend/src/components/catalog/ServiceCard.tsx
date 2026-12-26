import { Check, Plus } from 'lucide-react'
import { useCart } from '../../context/cart-context'
import { formatSoles } from '../../lib/format'
import { handleSpotlightMove } from '../../lib/spotlight'
import type { ServiceCatalogItem } from '../../types/catalog'
import { ParallaxImage } from '../ui/ParallaxImage'

interface ServiceCardProps {
  service: ServiceCatalogItem
}

export function ServiceCard({ service }: ServiceCardProps) {
  const { add, has, isFull } = useCart()
  const inCart = has(service.id)
  const limitReached = isFull && !inCart

  return (
    <article
      onMouseMove={handleSpotlightMove}
      className="v2-spotlight v2-spotlight-light group flex h-full flex-col overflow-hidden rounded-[1.9rem] border border-line bg-white shadow-[0_20px_50px_-38px_rgba(3,15,43,0.45)] transition duration-300 hover:-translate-y-2 hover:border-electric/35 hover:shadow-[0_36px_70px_-30px_rgba(31,91,255,0.5)]"
    >
      <div className="relative m-3 mb-0 aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-mist">
        {service.imageUrl ? (
          <div className="absolute inset-0 transition duration-700 ease-out group-hover:scale-[1.04]">
            <ParallaxImage
              src={service.imageUrl}
              alt={service.name}
              distance={10}
              className="relative h-full w-full"
            />
          </div>
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted">Sin imagen</div>
        )}
        {service.categoryName && (
          <span className="v2-chip absolute left-4 top-4 z-[2] max-w-[calc(100%-2rem)] truncate bg-white/95 text-navy">
            {service.categoryName}
          </span>
        )}
        <span className="v2-chip absolute bottom-4 left-4 z-[2] bg-navy/90 text-white">
          {formatSoles(service.price)}
        </span>
        {inCart && (
          <span className="v2-chip absolute bottom-4 right-4 z-[2] bg-electric text-white">
            <Check className="h-3 w-3" aria-hidden="true" />
            Agregado
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <h3 className="text-xl font-extrabold leading-tight tracking-[-0.03em] text-ink">
          {service.name}
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">
          {service.description ?? 'Tratamiento fisioterapéutico especializado.'}
        </p>

        <div className="mt-auto flex items-center justify-between gap-4 border-t border-line pt-5">
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
              Sesión de 45 min
            </span>
            <span className="mt-0.5 block text-2xl font-extrabold tracking-[-0.04em] text-ink">
              {formatSoles(service.price)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => add(service)}
            disabled={limitReached}
            aria-label={
              inCart
                ? `${service.name} ya está en el carrito`
                : limitReached
                  ? `${service.name}: máximo 3 servicios por cita`
                  : `Agregar ${service.name} al carrito`
            }
            className={`v2-btn v2-btn-sm ${
              inCart
                ? 'border border-electric/25 bg-electric/10 text-electric'
                : limitReached
                  ? 'cursor-not-allowed border border-line bg-mist text-muted'
                  : 'v2-btn-blue'
            }`}
          >
            {inCart ? (
              <>
                En el carrito
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            ) : limitReached ? (
              'Máximo 3'
            ) : (
              <>
                Agregar
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  )
}
