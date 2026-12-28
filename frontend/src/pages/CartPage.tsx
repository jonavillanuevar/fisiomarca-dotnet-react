import { ArrowRight, Clock3, ShoppingBag, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Reveal } from '../components/ui/Reveal'
import { MAX_CART_ITEMS, useCart } from '../context/cart-context'
import { formatSoles } from '../lib/format'

export function CartPage() {
  const { items, count, total, isFull, remove } = useCart()
  const totalDuration = count * 45

  return (
    <div className="bg-mist">
      <section className="relative overflow-hidden bg-navy pb-16 pt-36 text-white lg:pt-44">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full bg-electric/30 blur-3xl"
        />
        <div className="v2-container relative">
          <Reveal>
            <span className="v2-chip border border-white/20 bg-white/10 text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-electric-soft" aria-hidden="true" />
              Carrito
            </span>
            <h1 className="mt-5 max-w-3xl text-4xl font-extrabold tracking-[-0.045em] sm:text-5xl lg:text-6xl">
              Tu carrito de servicios.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70">
              Elige hasta {MAX_CART_ITEMS} servicios por cita y continúa al checkout para escoger
              fecha y horario. Cada servicio se reserva en una sesión consecutiva de 45 minutos
              (135 minutos como máximo).
            </p>
          </Reveal>
        </div>
      </section>

      <section className="relative z-10 pb-24 pt-10">
        <div className="v2-container">
          {items.length === 0 ? (
            <Reveal variant="scale">
              <div className="mx-auto flex max-w-xl flex-col items-center rounded-[2.2rem] border border-line bg-white px-6 py-14 text-center shadow-[0_30px_70px_-40px_rgba(3,15,43,0.45)] sm:px-10">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-electric/10 text-electric">
                  <ShoppingBag className="h-7 w-7" aria-hidden="true" />
                </span>
                <h2 className="mt-5 text-2xl font-extrabold tracking-[-0.03em] text-ink">
                  Tu carrito está vacío
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
                  Agrega hasta {MAX_CART_ITEMS} servicios desde el catálogo. No hay cantidades: cada
                  servicio se agrega una sola vez.
                </p>
                <Link to="/servicios" className="v2-btn v2-btn-blue mt-7">
                  Ver servicios
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </Reveal>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Lista de servicios */}
              <Reveal variant="tilt" className="lg:col-span-8">
                <div className="overflow-hidden rounded-[2.2rem] border border-line bg-white shadow-[0_30px_70px_-42px_rgba(3,15,43,0.45)]">
                  <ul className="divide-y divide-line">
                    {items.map((item) => (
                      <li key={item.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-[1.25rem] bg-mist">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="h-full w-full object-cover"
                              loading="lazy"
                              decoding="async"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[10px] text-muted">
                              Sin imagen
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <span className="v2-chip bg-mist text-muted">
                            {item.categoryName ?? 'Fisioterapia'}
                          </span>
                          <h2 className="mt-2 text-xl font-extrabold leading-tight tracking-[-0.03em] text-ink">
                            {item.name}
                          </h2>
                          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-muted">
                            <Clock3 className="h-3.5 w-3.5 text-electric" aria-hidden="true" />
                            Sesión de 45 minutos
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                          <span className="text-2xl font-extrabold tracking-[-0.04em] text-ink">
                            {formatSoles(item.price)}
                          </span>
                          <button
                            type="button"
                            onClick={() => remove(item.id)}
                            aria-label={`Quitar ${item.name} del carrito`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-2 text-xs font-bold text-muted transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Quitar
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to="/servicios"
                  className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-ink transition hover:text-electric"
                >
                  <ArrowRight className="h-4 w-4 rotate-180" aria-hidden="true" />
                  Seguir eligiendo servicios
                </Link>
                {isFull && (
                  <p className="mt-2 text-xs font-semibold text-muted">
                    Llegaste al máximo de {MAX_CART_ITEMS} servicios por cita. Quita uno para
                    agregar otro.
                  </p>
                )}
              </Reveal>

              {/* Resumen: las tarjetas empiezan debajo del hero, sobre la superficie clara. */}
              <Reveal delay={0.08} variant="tilt" className="lg:col-span-4">
                <aside className="rounded-[2.2rem] bg-navy p-6 text-white shadow-[0_30px_70px_-35px_rgba(3,15,43,0.8)] sm:p-7">
                  <span className="v2-eyebrow text-electric-soft">Resumen</span>
                  <h2 className="mt-3 text-2xl font-extrabold tracking-[-0.03em]">Tu reserva</h2>

                  <dl className="mt-6 space-y-3 border-t border-white/10 pt-5 text-sm">
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-white/60">Servicios</dt>
                      <dd className="font-bold">
                        {count} de {MAX_CART_ITEMS}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-white/60">Duración total</dt>
                      <dd className="font-bold">{totalDuration} min</dd>
                    </div>
                    <div className="flex items-end justify-between gap-4 border-t border-white/10 pt-4">
                      <dt className="font-semibold text-white/70">Total</dt>
                      <dd className="text-3xl font-extrabold tracking-[-0.04em]">
                        {formatSoles(total)}
                      </dd>
                    </div>
                  </dl>

                  <Link to="/checkout" className="v2-btn v2-btn-white mt-6 w-full">
                    Continuar al checkout
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>

                  <p className="mt-4 text-xs leading-relaxed text-white/55">
                    El pago se realiza en línea al confirmar la reserva. La franja queda
                    reservada 15 minutos mientras completas el pago.
                  </p>
                </aside>
              </Reveal>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
