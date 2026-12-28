import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CalendarX2,
  CheckCircle2,
  Clock3,
  CreditCard,
  LoaderCircle,
  MessageCircle,
  RefreshCw,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { SlotPicker } from '../components/booking/SlotPicker'
import { Reveal } from '../components/ui/Reveal'
import { useAuth } from '../context/auth-context'
import {
  cancelAppointment,
  getAvailability,
  getMyAppointments,
  rescheduleAppointment,
} from '../lib/appointmentsApi'
import {
  formatDateInputLong,
  hoursUntil,
  limaDateInputFromUtc,
  limaDateParts,
  limaDateTime,
  limaTimeRange,
  todayLimaInput,
} from '../lib/appointments'
import { ApiError } from '../lib/authApi'
import { whatsAppUrl } from '../lib/constants'
import { formatSoles } from '../lib/format'
import { isPaidStatus, paymentStatusLabels, paymentStatusStyles } from '../lib/payments'
import type { Appointment, Availability } from '../types/appointments'

const statusStyles: Record<Appointment['status'], string> = {
  PendientePago: 'bg-amber-50 text-amber-700',
  Programada: 'bg-electric/10 text-electric',
  Atendida: 'bg-emerald-50 text-emerald-700',
  Cancelada: 'bg-red-50 text-red-600',
}

export function MyAppointmentsPage() {
  const { withAuth } = useAuth()

  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)

  const [confirmingCancelId, setConfirmingCancelId] = useState<number | null>(null)
  const [cancellingId, setCancellingId] = useState<number | null>(null)

  const [reschedulingId, setReschedulingId] = useState<number | null>(null)
  const [rescheduleServiceId, setRescheduleServiceId] = useState<number | null>(null)
  const [rescheduleDate, setRescheduleDate] = useState(todayLimaInput)
  const [rescheduleAttempt, setRescheduleAttempt] = useState(0)
  const [rescheduleAvailability, setRescheduleAvailability] = useState<Availability | null>(null)
  const [rescheduleLoading, setRescheduleLoading] = useState(false)
  const [rescheduleError, setRescheduleError] = useState<string | null>(null)
  const [rescheduleSelected, setRescheduleSelected] = useState<string | null>(null)
  const [rescheduleSaving, setRescheduleSaving] = useState(false)

  useEffect(() => {
    let active = true

    withAuth((token) => getMyAppointments(token))
      .then((data) => {
        if (!active) return
        setAppointments(data)
        setLoading(false)
      })
      .catch((requestError: unknown) => {
        if (!active) return
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : 'No se pudieron cargar tus reservas. Inténtalo de nuevo.',
        )
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [withAuth])

  useEffect(() => {
    if (!reschedulingId || !rescheduleServiceId) return

    const controller = new AbortController()
    // oxlint-disable-next-line react/set-state-in-effect
    setRescheduleLoading(true)
    setRescheduleError(null)
    setRescheduleSelected(null)
    setRescheduleAvailability(null)

    getAvailability(rescheduleDate, [rescheduleServiceId], reschedulingId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        setRescheduleAvailability(data)
        setRescheduleLoading(false)
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return
        setRescheduleError(
          requestError instanceof Error
            ? requestError.message
            : 'No se pudo consultar la disponibilidad.',
        )
        setRescheduleLoading(false)
      })

    return () => controller.abort()
  }, [reschedulingId, rescheduleServiceId, rescheduleDate, rescheduleAttempt])

  function openReschedule(appointment: Appointment) {
    setActionError(null)
    setActionSuccess(null)
    setConfirmingCancelId(null)
    setReschedulingId(appointment.id)
    setRescheduleServiceId(appointment.serviceId)
    setRescheduleDate(limaDateInputFromUtc(appointment.startUtc))
    setRescheduleError(null)
    setRescheduleSelected(null)
  }

  function closeReschedule() {
    setReschedulingId(null)
    setRescheduleServiceId(null)
    setRescheduleError(null)
    setRescheduleSelected(null)
  }

  async function handleCancel(appointmentId: number) {
    setCancellingId(appointmentId)
    setActionError(null)
    setActionSuccess(null)

    const previous = appointments.find((appointment) => appointment.id === appointmentId)
    try {
      const updated = await withAuth((token) => cancelAppointment(token, appointmentId))
      setAppointments((current) =>
        current.map((appointment) => {
          if (appointment.id === updated.id) return updated
          // Las citas de una misma orden comparten estado de pago y reembolso.
          if (updated.paymentReference && appointment.paymentReference === updated.paymentReference) {
            return {
              ...appointment,
              paymentStatus: updated.paymentStatus,
              refundedAmount: updated.refundedAmount,
              checkoutUrl: updated.checkoutUrl,
            }
          }
          return appointment
        }),
      )
      setConfirmingCancelId(null)

      const refundDelta = (updated.refundedAmount ?? 0) - (previous?.refundedAmount ?? 0)
      if (previous?.status === 'PendientePago') {
        setActionSuccess('Reserva pendiente cancelada. La franja quedó libre y no se realizó ningún cobro.')
      } else if (refundDelta > 0) {
        setActionSuccess(
          `Cita cancelada. Se procesó la devolución automática de ${formatSoles(refundDelta)} a tu medio de pago.`,
        )
      } else if (previous && isPaidStatus(previous.paymentStatus)) {
        setActionSuccess(
          'Cita cancelada. Faltaban menos de 24 horas para el inicio, por lo que no corresponde devolución.',
        )
      } else {
        setActionSuccess('Cita cancelada. La franja quedó libre nuevamente.')
      }
    } catch (requestError) {
      setActionError(
        requestError instanceof ApiError
          ? requestError.message
          : 'No se pudo cancelar la cita. Inténtalo de nuevo.',
      )
      setConfirmingCancelId(null)
    } finally {
      setCancellingId(null)
    }
  }

  async function handleReschedule(appointmentId: number) {
    if (!rescheduleSelected) return

    setRescheduleSaving(true)
    setRescheduleError(null)
    setActionError(null)
    setActionSuccess(null)

    const previous = appointments.find((appointment) => appointment.id === appointmentId)
    try {
      const updated = await withAuth((token) =>
        rescheduleAppointment(token, appointmentId, {
          date: rescheduleDate,
          startTime: rescheduleSelected,
        }),
      )
      setAppointments((current) =>
        current.map((appointment) => (appointment.id === updated.id ? updated : appointment)),
      )
      closeReschedule()
      setActionSuccess(
        isPaidStatus(previous?.paymentStatus)
          ? 'Cita reprogramada correctamente. Se conserva el servicio y el importe pagado.'
          : 'Cita reprogramada correctamente. Se aplicó el precio vigente del servicio.',
      )
    } catch (requestError) {
      setRescheduleError(
        requestError instanceof ApiError
          ? requestError.message
          : 'No se pudo reprogramar la cita. Inténtalo de nuevo.',
      )
      setRescheduleAttempt((value) => value + 1)
    } finally {
      setRescheduleSaving(false)
    }
  }

  const upcoming = appointments
    .filter(
      (appointment) =>
        appointment.status === 'Programada' || appointment.status === 'PendientePago',
    )
    .sort((a, b) => a.startUtc.localeCompare(b.startUtc))
  const history = appointments
    .filter(
      (appointment) =>
        appointment.status !== 'Programada' && appointment.status !== 'PendientePago',
    )
    .sort((a, b) => b.startUtc.localeCompare(a.startUtc))

  const selectedRescheduleSlot =
    rescheduleAvailability?.slots.find(
      (slot) => slot.startTime === rescheduleSelected && slot.available,
    ) ?? null

  const renderAppointment = (appointment: Appointment) => {
    const dateParts = limaDateParts(appointment.startUtc)
    const isConfirmingCancel = confirmingCancelId === appointment.id
    const isRescheduling = reschedulingId === appointment.id
    const canModify = appointment.canCancel || appointment.canReschedule

    return (
      <article
        key={appointment.id}
        className="rounded-[2rem] border border-line bg-white p-5 shadow-[0_24px_55px_-42px_rgba(3,15,43,0.45)] sm:p-6"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex gap-4">
            <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-[1.4rem] bg-navy text-white">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-electric-soft">
                {dateParts.weekday}
              </span>
              <span className="text-3xl font-extrabold leading-none">{dateParts.day}</span>
              <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-white/60">
                {dateParts.month} {dateParts.year}
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl font-extrabold leading-tight tracking-[-0.03em] text-ink">
                  {appointment.serviceName}
                </h3>
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.06em] ${statusStyles[appointment.status]}`}
                >
                  {appointment.status}
                </span>
              </div>
              <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-muted">
                <Clock3 className="h-4 w-4 text-electric" aria-hidden="true" />
                {limaTimeRange(appointment.startUtc, appointment.endUtc)}
              </p>
              <p className="mt-1 text-sm font-extrabold text-ink">
                {formatSoles(appointment.servicePrice)}
              </p>
              {appointment.notes && (
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                  <span className="font-semibold text-ink">Nota:</span> {appointment.notes}
                </p>
              )}
              {(appointment.paymentReference || appointment.paymentStatus) && (
                <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-muted">
                  {appointment.paymentStatus && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.06em] ${paymentStatusStyles[appointment.paymentStatus]}`}
                    >
                      {paymentStatusLabels[appointment.paymentStatus]}
                    </span>
                  )}
                  {appointment.paymentReference && (
                    <span className="break-all">Ref. {appointment.paymentReference}</span>
                  )}
                  {appointment.status === 'PendientePago' && appointment.paymentExpiresAtUtc && (
                    <span className="text-amber-700">
                      Retención hasta {limaDateTime(appointment.paymentExpiresAtUtc)}
                    </span>
                  )}
                  {(appointment.refundedAmount ?? 0) > 0 && (
                    <span className="text-sky-700">
                      Reembolsado: {formatSoles(appointment.refundedAmount ?? 0)}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row lg:flex-col lg:items-end">
            {appointment.status === 'PendientePago' && appointment.paymentReference && (
              <Link
                to={`/pago/${encodeURIComponent(appointment.paymentReference)}`}
                className="v2-btn v2-btn-blue v2-btn-sm"
              >
                <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                Completar pago
              </Link>
            )}
            {appointment.canReschedule && !isRescheduling && (
              <button
                type="button"
                onClick={() => openReschedule(appointment)}
                className="v2-btn v2-btn-outline-dark v2-btn-sm"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Reprogramar
              </button>
            )}
            {appointment.canCancel && !isConfirmingCancel && (
              <button
                type="button"
                onClick={() => {
                  setConfirmingCancelId(appointment.id)
                  setActionError(null)
                  setActionSuccess(null)
                  if (isRescheduling) closeReschedule()
                }}
                className="v2-btn v2-btn-sm border border-line bg-white text-muted hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <CalendarX2 className="h-3.5 w-3.5" aria-hidden="true" />
                Cancelar cita
              </button>
            )}
            {appointment.status === 'Programada' && !canModify && (
              <p className="max-w-[15rem] text-xs leading-relaxed text-muted lg:text-right">
                Reprogramar está disponible hasta 24 horas antes. Si cancelas con menos de 24
                horas, no corresponde devolución.
              </p>
            )}
            {appointment.status === 'Programada' &&
              appointment.canCancel &&
              !appointment.canReschedule && (
                <p className="max-w-[15rem] text-xs leading-relaxed text-muted lg:text-right">
                  Cancelar con menos de 24 horas no genera devolución.
                </p>
              )}
          </div>
        </div>

        {isConfirmingCancel && (
          <div className="mt-5 flex flex-col gap-3 rounded-[1.4rem] border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-semibold text-red-800">
              {appointment.status === 'PendientePago'
                ? '¿Cancelar esta reserva pendiente? Se cancelará la orden de pago y la franja quedará libre. No se realizará ningún cobro.'
                : isPaidStatus(appointment.paymentStatus) && hoursUntil(appointment.startUtc) >= 24
                  ? `¿Cancelar esta cita? Se devolverá automáticamente ${formatSoles(appointment.servicePrice)} a tu medio de pago original y la franja quedará libre. Esta acción no se puede deshacer.`
                  : isPaidStatus(appointment.paymentStatus)
                    ? '¿Cancelar esta cita? Faltan menos de 24 horas para el inicio: la franja quedará libre, pero no se devolverá el dinero. Esta acción no se puede deshacer.'
                    : '¿Cancelar esta cita? La franja quedará libre y esta acción no se puede deshacer.'}
            </p>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                disabled={cancellingId === appointment.id}
                onClick={() => handleCancel(appointment.id)}
                className="rounded-full bg-red-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {cancellingId === appointment.id ? 'Cancelando…' : 'Sí, cancelar'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingCancelId(null)}
                className="rounded-full border border-red-200 bg-white px-4 py-2 text-sm font-bold text-red-700 transition hover:bg-red-100"
              >
                No, volver
              </button>
            </div>
          </div>
        )}

        {isRescheduling && (
          <div className="mt-5 rounded-[1.6rem] border border-line bg-mist p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-lg font-extrabold tracking-[-0.02em] text-ink">
                  Reprogramar cita
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {isPaidStatus(appointment.paymentStatus)
                    ? 'Elige una nueva fecha y hora disponible. Se conserva el servicio y el importe pagado; solo cambia la fecha y hora.'
                    : 'Elige una nueva fecha y hora disponible. Se mantiene el servicio y se aplica su precio vigente.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeReschedule}
                aria-label="Cerrar reprogramación"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-white text-muted transition hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 sm:items-end">
              <div>
                <label htmlFor={`reschedule-date-${appointment.id}`} className="v2-label">
                  Nueva fecha
                </label>
                <input
                  id={`reschedule-date-${appointment.id}`}
                  type="date"
                  value={rescheduleDate}
                  min={todayLimaInput()}
                  onChange={(event) => setRescheduleDate(event.target.value)}
                  className="v2-input"
                />
              </div>
              <p className="text-xs leading-relaxed text-muted">
                Atendemos de lunes a viernes. Los feriados nacionales están bloqueados.
              </p>
            </div>

            <div className="mt-5">
              {rescheduleLoading ? (
                <div className="flex items-center gap-2.5 rounded-[1.3rem] bg-white px-4 py-4 text-sm font-semibold text-muted">
                  <LoaderCircle className="h-4 w-4 animate-spin text-electric" aria-hidden="true" />
                  Consultando disponibilidad…
                </div>
              ) : rescheduleError ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1.3rem] border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-semibold text-red-700">
                  <span className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {rescheduleError}
                  </span>
                  <button
                    type="button"
                    onClick={() => setRescheduleAttempt((value) => value + 1)}
                    className="v2-btn v2-btn-outline-dark v2-btn-sm"
                  >
                    Reintentar
                  </button>
                </div>
              ) : rescheduleAvailability && !rescheduleAvailability.isOpen ? (
                <div className="rounded-[1.3rem] bg-white px-4 py-4 text-sm font-semibold text-muted">
                  {rescheduleAvailability.closedMessage ??
                    'No hay atención disponible para esa fecha.'}
                </div>
              ) : rescheduleAvailability &&
                rescheduleAvailability.slots.every((slot) => !slot.available) ? (
                <div className="rounded-[1.3rem] bg-white px-4 py-4 text-sm font-semibold text-muted">
                  No hay horarios disponibles para esa fecha. Prueba con otro día.
                </div>
              ) : rescheduleAvailability ? (
                <SlotPicker
                  slots={rescheduleAvailability.slots}
                  selected={rescheduleSelected}
                  onSelect={(startTime) => {
                    setRescheduleSelected(startTime)
                    setRescheduleError(null)
                  }}
                />
              ) : null}
            </div>

            {selectedRescheduleSlot && (
              <p className="mt-4 rounded-[1.2rem] bg-white px-4 py-3 text-sm font-semibold text-ink">
                Nueva cita: {formatDateInputLong(rescheduleDate)} ·{' '}
                {selectedRescheduleSlot.startTime} – {selectedRescheduleSlot.endTime}
              </p>
            )}

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                disabled={!selectedRescheduleSlot || rescheduleSaving || rescheduleLoading}
                onClick={() => handleReschedule(appointment.id)}
                className="v2-btn v2-btn-blue v2-btn-sm"
              >
                {rescheduleSaving ? (
                  <>
                    <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Guardando…
                  </>
                ) : (
                  <>
                    Guardar nueva fecha
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={closeReschedule}
                className="text-sm font-bold text-muted transition hover:text-ink"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </article>
    )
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
              Mis reservas
            </span>
            <h1 className="mt-5 max-w-3xl text-4xl font-extrabold tracking-[-0.045em] sm:text-5xl lg:text-6xl">
              Tus próximas sesiones.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70">
              Revisa y completa tus pagos pendientes, cancela o reprograma. Si cancelas con 24
              horas o más de anticipación recibes la devolución automática; con menos de 24 horas
              no corresponde devolución. Cada servicio de una reserva múltiple se gestiona por
              separado.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <Link to="/servicios" className="v2-btn v2-btn-white v2-btn-sm">
                Reservar otra sesión
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <a
                href={whatsAppUrl('Hola FisioMarca, necesito ayuda con mis reservas.')}
                target="_blank"
                rel="noopener noreferrer"
                className="v2-btn v2-btn-outline-light v2-btn-sm"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Escríbenos por WhatsApp
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="relative z-10 pb-24 pt-10">
        <div className="v2-container space-y-8">
          {actionSuccess && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-[1.4rem] border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-semibold text-emerald-800"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {actionSuccess}
            </div>
          )}
          {actionError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[1.4rem] border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-semibold text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {actionError}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2.5 rounded-[2rem] border border-line bg-white px-6 py-16 text-sm font-semibold text-muted">
              <LoaderCircle className="h-5 w-5 animate-spin text-electric" aria-hidden="true" />
              Cargando tus reservas…
            </div>
          ) : error ? (
            <div className="flex flex-col items-center rounded-[2rem] border border-red-200 bg-white px-6 py-14 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-red-50 text-red-600">
                <AlertCircle className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="mt-4 text-lg font-extrabold text-ink">No pudimos cargar tus reservas</p>
              <p className="mt-1.5 max-w-md text-sm text-muted">{error}</p>
            </div>
          ) : appointments.length === 0 ? (
            <Reveal variant="scale">
              <div className="mx-auto flex max-w-xl flex-col items-center rounded-[2.2rem] border border-line bg-white px-6 py-14 text-center shadow-[0_30px_70px_-40px_rgba(3,15,43,0.45)] sm:px-10">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-electric/10 text-electric">
                  <CalendarDays className="h-7 w-7" aria-hidden="true" />
                </span>
                <h2 className="mt-5 text-2xl font-extrabold tracking-[-0.03em] text-ink">
                  Aún no tienes reservas
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
                  Elige los servicios que necesitas, agrégalos al carrito y reserva tu primera cita.
                </p>
                <Link to="/servicios" className="v2-btn v2-btn-blue mt-7">
                  Ver servicios
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </Reveal>
          ) : (
            <>
              {upcoming.length > 0 && (
                <div>
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-ink">
                      Próximas sesiones
                    </h2>
                    <span className="rounded-full bg-electric/10 px-3 py-1 text-xs font-extrabold text-electric">
                      {upcoming.length}
                    </span>
                  </div>
                  <div className="space-y-4">{upcoming.map(renderAppointment)}</div>
                </div>
              )}

              {history.length > 0 && (
                <div>
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-ink">
                      Historial
                    </h2>
                    <span className="rounded-full bg-ink/[0.06] px-3 py-1 text-xs font-extrabold text-muted">
                      {history.length}
                    </span>
                  </div>
                  <div className="space-y-4">{history.map(renderAppointment)}</div>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  )
}
