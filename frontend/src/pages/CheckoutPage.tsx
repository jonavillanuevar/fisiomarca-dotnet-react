import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  LoaderCircle,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SlotPicker } from '../components/booking/SlotPicker'
import { Reveal } from '../components/ui/Reveal'
import { useAuth } from '../context/auth-context'
import { useCart } from '../context/cart-context'
import { createAppointment, getAvailability } from '../lib/appointmentsApi'
import {
  formatDateInputLong,
  nextBusinessDateInput,
  todayLimaInput,
} from '../lib/appointments'
import { ApiError } from '../lib/authApi'
import { formatSoles } from '../lib/format'
import type { Availability } from '../types/appointments'

/** Devuelve la ruta interna si la URL del checkout pertenece a esta misma web; si no, null. */
function internalPath(url: string): string | null {
  if (url.startsWith('/')) return url
  try {
    const parsed = new URL(url)
    if (parsed.origin === window.location.origin) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`
    }
  } catch {
    // URL externa o mal formada: se trata como externa.
  }
  return null
}

export function CheckoutPage() {
  const { withAuth } = useAuth()
  const navigate = useNavigate()
  const { items, count, total, clear } = useCart()
  const serviceIds = useMemo(() => items.map((item) => item.id), [items])

  const [date, setDate] = useState(nextBusinessDateInput)
  const [attempt, setAttempt] = useState(0)
  const [availability, setAvailability] = useState<Availability | null>(null)
  const [loading, setLoading] = useState(true)
  const [availabilityError, setAvailabilityError] = useState<string | null>(null)
  const [selectedStart, setSelectedStart] = useState<string | null>(null)
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [bookingError, setBookingError] = useState<string | null>(null)

  useEffect(() => {
    if (serviceIds.length === 0) return

    const controller = new AbortController()
    // Sincroniza el estado de carga con la nueva consulta de disponibilidad.
    // oxlint-disable-next-line react/set-state-in-effect
    setLoading(true)
    setAvailabilityError(null)
    setSelectedStart(null)

    getAvailability(date, serviceIds, undefined, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        setAvailability(data)
        setLoading(false)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setAvailabilityError(
          error instanceof Error ? error.message : 'No se pudo consultar la disponibilidad.',
        )
        setLoading(false)
      })

    return () => controller.abort()
  }, [date, serviceIds, attempt])

  const selectedSlot =
    availability?.slots.find((slot) => slot.startTime === selectedStart && slot.available) ?? null
  const totalDuration = count * 45

  async function handleConfirm() {
    if (!selectedStart) return

    setSubmitting(true)
    setBookingError(null)

    try {
      const booking = await withAuth((token) =>
        createAppointment(token, {
          serviceIds,
          date,
          startTime: selectedStart,
          notes: notes.trim() || null,
        }),
      )
      const checkoutUrl = booking.payment?.checkoutUrl
      if (!checkoutUrl) {
        setBookingError('La reserva se creó, pero no se pudo iniciar el pago. Revisa "Mis reservas".')
        setAttempt((value) => value + 1)
        return
      }

      clear()
      const localPath = internalPath(checkoutUrl)
      if (localPath) {
        navigate(localPath)
      } else {
        window.location.assign(checkoutUrl)
      }
    } catch (error) {
      setBookingError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo confirmar la reserva. Inténtalo de nuevo.',
      )
      setAttempt((value) => value + 1)
    } finally {
      setSubmitting(false)
    }
  }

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
              Checkout
            </span>
            <h1 className="mt-5 max-w-3xl text-4xl font-extrabold tracking-[-0.045em] sm:text-5xl lg:text-6xl">
              Confirma tu reserva.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70">
              Elige el día y la hora que mejor te acomoden. Crearemos una cita de 45 minutos por
              cada servicio, de forma consecutiva, y reservaremos tu franja durante 15 minutos
              mientras completas el pago en línea.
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
                  <CalendarDays className="h-7 w-7" aria-hidden="true" />
                </span>
                <h2 className="mt-5 text-2xl font-extrabold tracking-[-0.03em] text-ink">
                  No tienes servicios en el carrito
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
                  Agrega uno o más servicios del catálogo para poder reservar tu cita.
                </p>
                <Link to="/servicios" className="v2-btn v2-btn-blue mt-7">
                  Ver servicios
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </Reveal>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Resumen del carrito */}
              <Reveal className="lg:col-span-5">
                <aside className="rounded-[2.2rem] border border-line bg-white p-6 shadow-[0_30px_70px_-42px_rgba(3,15,43,0.45)] sm:p-7 lg:sticky lg:top-28">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="v2-eyebrow text-electric">Tu reserva</span>
                      <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-ink">
                        {count} {count === 1 ? 'servicio' : 'servicios'}
                      </h2>
                    </div>
                    <Link
                      to="/carrito"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-muted transition hover:text-ink"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      Editar carrito
                    </Link>
                  </div>

                  <ul className="mt-5 space-y-3 border-t border-line pt-5">
                    {items.map((item) => (
                      <li key={item.id} className="flex items-center gap-3">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-[0.9rem] bg-mist">
                          {item.imageUrl && (
                            <img
                              src={item.imageUrl}
                              alt=""
                              className="h-full w-full object-cover"
                              loading="lazy"
                              decoding="async"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-ink">{item.name}</p>
                          <p className="text-[11px] font-semibold text-muted">45 min</p>
                        </div>
                        <span className="text-sm font-extrabold text-ink">
                          {formatSoles(item.price)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <dl className="mt-5 space-y-2.5 border-t border-line pt-5 text-sm">
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-muted">Duración total</dt>
                      <dd className="font-bold text-ink">{totalDuration} min</dd>
                    </div>
                    <div className="flex items-end justify-between gap-4 border-t border-line pt-4">
                      <dt className="font-semibold text-ink">Total</dt>
                      <dd className="text-3xl font-extrabold tracking-[-0.04em] text-ink">
                        {formatSoles(total)}
                      </dd>
                    </div>
                  </dl>

                  <p className="mt-5 rounded-[1.2rem] bg-mist px-4 py-3 text-xs leading-relaxed text-muted">
                    El pago es obligatorio en línea con Mercado Pago. Al confirmar reservamos tu
                    franja durante 15 minutos; si el pago no se completa, la franja se libera.
                    Puedes cancelar con 24 horas o más de anticipación y recibirás la devolución
                    automática a tu medio de pago.
                  </p>
                </aside>
              </Reveal>

              {/* Selección de fecha y hora */}
              <Reveal delay={0.08} variant="tilt" className="lg:col-span-7">
                <div className="rounded-[2.2rem] border border-line bg-white p-6 shadow-[0_30px_70px_-42px_rgba(3,15,43,0.45)] sm:p-8">
                  <div className="grid gap-5 sm:grid-cols-2 sm:items-end">
                    <div>
                      <label htmlFor="checkout-date" className="v2-label">
                        Fecha de la cita
                      </label>
                      <input
                        id="checkout-date"
                        type="date"
                        value={date}
                        min={todayLimaInput()}
                        onChange={(event) => {
                          setDate(event.target.value)
                          setBookingError(null)
                        }}
                        className="v2-input"
                      />
                    </div>
                    <p className="text-xs leading-relaxed text-muted">
                      Atendemos de lunes a viernes, de 7:00 a.m. a 7:00 p.m. Los feriados nacionales
                      están bloqueados.
                    </p>
                  </div>

                  <div className="mt-6 border-t border-line pt-6">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h3 className="text-lg font-extrabold tracking-[-0.02em] text-ink">
                        Horarios disponibles
                      </h3>
                      {selectedSlot && (
                        <span className="hidden rounded-full bg-electric/10 px-3 py-1 text-xs font-extrabold text-electric sm:inline-flex">
                          {selectedSlot.startTime} – {selectedSlot.endTime}
                        </span>
                      )}
                    </div>

                    {loading ? (
                      <div className="flex items-center gap-2.5 rounded-[1.4rem] bg-mist px-4 py-5 text-sm font-semibold text-muted">
                        <LoaderCircle className="h-4 w-4 animate-spin text-electric" aria-hidden="true" />
                        Consultando disponibilidad…
                      </div>
                    ) : availabilityError ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1.4rem] border border-red-200 bg-red-50 px-4 py-4 text-sm font-semibold text-red-700">
                        <span className="flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          {availabilityError}
                        </span>
                        <button
                          type="button"
                          onClick={() => setAttempt((value) => value + 1)}
                          className="v2-btn v2-btn-outline-dark v2-btn-sm"
                        >
                          Reintentar
                        </button>
                      </div>
                    ) : availability && !availability.isOpen ? (
                      <div className="rounded-[1.4rem] bg-mist px-4 py-5 text-sm font-semibold text-muted">
                        {availability.closedMessage ?? 'No hay atención disponible para esa fecha.'}
                      </div>
                    ) : availability && availability.slots.every((slot) => !slot.available) ? (
                      <div className="rounded-[1.4rem] bg-mist px-4 py-5 text-sm font-semibold text-muted">
                        No hay horarios disponibles para esa fecha. Prueba con otro día.
                      </div>
                    ) : availability ? (
                      <SlotPicker
                        slots={availability.slots}
                        selected={selectedStart}
                        onSelect={(startTime) => {
                          setSelectedStart(startTime)
                          setBookingError(null)
                        }}
                      />
                    ) : null}
                  </div>

                  <div className="mt-6 border-t border-line pt-6">
                    <label htmlFor="checkout-notes" className="v2-label">
                      Notas para el terapeuta (opcional)
                    </label>
                    <textarea
                      id="checkout-notes"
                      rows={3}
                      maxLength={500}
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      placeholder="Ej.: Tengo dolor lumbar desde hace unas semanas…"
                      className="v2-input resize-none"
                    />
                  </div>

                  {selectedSlot && availability?.isOpen && (
                    <div className="mt-5 rounded-[1.4rem] border border-electric/20 bg-electric/[0.06] px-4 py-4 text-sm">
                      <p className="font-extrabold text-ink">
                        {formatDateInputLong(date)} · {selectedSlot.startTime} – {selectedSlot.endTime}
                      </p>
                      <p className="mt-1 text-muted">
                        {count === 1 ? '1 servicio consecutivo' : `${count} servicios consecutivos`} ·{' '}
                        {totalDuration} min · Total {formatSoles(total)}
                      </p>
                    </div>
                  )}

                  {bookingError && (
                    <div
                      role="alert"
                      className="mt-5 flex items-start gap-2.5 rounded-[1.4rem] border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-semibold text-red-700"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      {bookingError}
                    </div>
                  )}

                  <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      type="button"
                      onClick={handleConfirm}
                      disabled={!selectedSlot || submitting || loading}
                      className="v2-btn v2-btn-blue w-full sm:w-auto"
                    >
                      {submitting ? (
                        <>
                          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Creando reserva…
                        </>
                      ) : (
                        <>
                          Pagar y reservar
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </>
                      )}
                    </button>
                    <Link
                      to="/carrito"
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-muted transition hover:text-ink"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      Volver al carrito
                    </Link>
                  </div>
                </div>
              </Reveal>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
