import {
  AlertCircle,
  CalendarDays,
  CalendarX2,
  CheckCircle2,
  Clock3,
  FileSpreadsheet,
  FileText,
  LoaderCircle,
  MessageCircle,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Pagination } from '../components/admin/Pagination'
import { FormAlert } from '../components/auth/FormAlert'
import { SlotPicker } from '../components/booking/SlotPicker'
import { useAuth } from '../context/auth-context'
import {
  downloadAdminAppointmentsReport,
  getAdminAppointments,
  getAdminServices,
} from '../lib/adminApi'
import {
  cancelAppointment,
  attendAppointment,
  getAvailability,
  rescheduleAppointment,
} from '../lib/appointmentsApi'
import {
  formatDateInputLong,
  limaDateInputFromUtc,
  limaTime,
  limaTimeRange,
  todayLimaInput,
} from '../lib/appointments'
import { monthRangeLima } from '../lib/adminDates'
import { ApiError } from '../lib/authApi'
import { whatsAppUrlForPhone } from '../lib/constants'
import { formatSoles } from '../lib/format'
import { isPaidStatus, paymentStatusLabels, paymentStatusStyles } from '../lib/payments'
import type { AdminAppointment, AdminAppointmentList, AdminServiceItem } from '../types/admin'
import type { Availability as AppointmentAvailability } from '../types/appointments'

const PAGE_SIZE = 10

const statusStyles: Record<AdminAppointment['status'], string> = {
  PendientePago: 'bg-amber-50 text-amber-700',
  Programada: 'admin-status-programada bg-electric/10 text-electric',
  Atendida: 'bg-emerald-50 text-emerald-700',
  Cancelada: 'bg-red-50 text-red-700',
}

function displayDate(utc: string): string {
  const [year, month, day] = limaDateInputFromUtc(utc).split('-')
  return `${day}/${month}/${year}`
}

export function AdminReservationsPage() {
  const { withAuth } = useAuth()

  const today = todayLimaInput()
  const initialRange = monthRangeLima(today)
  const [searchParams] = useSearchParams()
  const initialSearch = searchParams.get('search') ?? ''
  const initialStatus = searchParams.get('status') ?? ''
  const initialService = searchParams.get('serviceId') ?? ''

  const [from, setFrom] = useState(searchParams.get('from') ?? initialRange.from)
  const [to, setTo] = useState(searchParams.get('to') ?? initialRange.to)
  const [statusFilter, setStatusFilter] = useState(initialStatus)
  const [serviceFilter, setServiceFilter] = useState(initialService)
  const [searchText, setSearchText] = useState(initialSearch)
  const [appliedSearch, setAppliedSearch] = useState(initialSearch)
  const [page, setPage] = useState(1)

  const [services, setServices] = useState<AdminServiceItem[]>([])
  const [data, setData] = useState<AdminAppointmentList | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [confirmingCancelId, setConfirmingCancelId] = useState<number | null>(null)
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [attendingId, setAttendingId] = useState<number | null>(null)
  const [exporting, setExporting] = useState<'pdf' | 'xlsx' | null>(null)

  const [rescheduleTarget, setRescheduleTarget] = useState<AdminAppointment | null>(null)
  const [rescheduleDate, setRescheduleDate] = useState(today)
  const [rescheduleAvailability, setRescheduleAvailability] = useState<AppointmentAvailability | null>(null)
  const [rescheduleLoading, setRescheduleLoading] = useState(false)
  const [rescheduleError, setRescheduleError] = useState<string | null>(null)
  const [rescheduleSelected, setRescheduleSelected] = useState<string | null>(null)
  const [rescheduleSaving, setRescheduleSaving] = useState(false)

  useEffect(() => {
    void withAuth((token) => getAdminServices(token))
      .then(setServices)
      .catch(() => {
        // El selector de servicios es opcional; si falla, el listado sigue funcionando.
      })
  }, [withAuth])

  useEffect(() => {
    const timeout = setTimeout(() => {
      setAppliedSearch(searchText.trim())
      setPage(1)
    }, 350)
    return () => clearTimeout(timeout)
  }, [searchText])

  useEffect(() => {
    let active = true
    withAuth((token) =>
      getAdminAppointments(token, {
        from: from || undefined,
        to: to || undefined,
        status: statusFilter || undefined,
        search: appliedSearch || undefined,
        serviceId: serviceFilter ? Number(serviceFilter) : undefined,
        page,
        pageSize: PAGE_SIZE,
      }),
    )
      .then((result) => {
        if (!active) return
        setData(result)
        if (result.page !== page) setPage(result.page)
        setError(null)
        setLoading(false)
      })
      .catch((requestError: unknown) => {
        if (!active) return
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : 'No se pudieron cargar las reservas. Inténtalo de nuevo.',
        )
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [from, to, statusFilter, serviceFilter, appliedSearch, page, reloadKey, withAuth])

  useEffect(() => {
    if (!rescheduleTarget) return

    const controller = new AbortController()
    // oxlint-disable-next-line react/set-state-in-effect
    setRescheduleLoading(true)
    setRescheduleError(null)
    setRescheduleSelected(null)
    setRescheduleAvailability(null)

    getAvailability(
      rescheduleDate,
      [rescheduleTarget.serviceId],
      rescheduleTarget.id,
      controller.signal,
    )
      .then((availability) => {
        if (controller.signal.aborted) return
        setRescheduleAvailability(availability)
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
  }, [rescheduleTarget, rescheduleDate, reloadKey])

  const activeFilters = {
    from: from || undefined,
    to: to || undefined,
    status: statusFilter || undefined,
    search: appliedSearch || undefined,
    serviceId: serviceFilter ? Number(serviceFilter) : undefined,
  }
  const appointments = data?.appointments ?? []

  function reload() {
    setReloadKey((value) => value + 1)
  }

  function clearFilters() {
    setFrom(initialRange.from)
    setTo(initialRange.to)
    setStatusFilter('')
    setServiceFilter('')
    setSearchText('')
    setAppliedSearch('')
    setPage(1)
    setError(null)
  }


  async function handleCancel(appointmentId: number) {
    setCancellingId(appointmentId)
    setError(null)
    setSuccess(null)
    const previous = appointments.find((appointment) => appointment.id === appointmentId)
    try {
      const updated = await withAuth((token) => cancelAppointment(token, appointmentId))
      setConfirmingCancelId(null)
      const refundDelta = (updated.refundedAmount ?? 0) - (previous?.refundedAmount ?? 0)
      if (previous?.status === 'PendientePago') {
        setSuccess('Reserva pendiente cancelada. La franja quedó libre y no hubo cobro.')
      } else if (refundDelta > 0) {
        setSuccess(
          `Cita cancelada. Se reembolsaron automáticamente ${formatSoles(refundDelta)} al cliente.`,
        )
      } else {
        setSuccess('Cita cancelada. La franja quedó libre nuevamente.')
      }
      reload()
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : 'No se pudo cancelar la cita. Inténtalo de nuevo.',
      )
      setConfirmingCancelId(null)
    } finally {
      setCancellingId(null)
    }
  }

  async function handleAttend(appointmentId: number) {
    setAttendingId(appointmentId)
    setError(null)
    setSuccess(null)
    try {
      await withAuth((token) => attendAppointment(token, appointmentId))
      setSuccess('La cita se marcó como Atendida.')
      reload()
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : 'No se pudo marcar la cita como atendida. Inténtalo de nuevo.',
      )
    } finally {
      setAttendingId(null)
    }
  }

  function openReschedule(appointment: AdminAppointment) {
    setConfirmingCancelId(null)
    setError(null)
    setSuccess(null)
    setRescheduleTarget(appointment)
    const originalDate = limaDateInputFromUtc(appointment.startUtc)
    setRescheduleDate(originalDate < today ? today : originalDate)
    setRescheduleSelected(null)
    setRescheduleError(null)
  }

  function closeReschedule() {
    if (rescheduleSaving) return
    setRescheduleTarget(null)
    setRescheduleError(null)
    setRescheduleSelected(null)
  }

  async function handleReschedule() {
    if (!rescheduleTarget || !rescheduleSelected) return
    const wasPaid = isPaidStatus(rescheduleTarget.paymentStatus)
    setRescheduleSaving(true)
    setRescheduleError(null)
    try {
      await withAuth((token) =>
        rescheduleAppointment(token, rescheduleTarget.id, {
          date: rescheduleDate,
          startTime: rescheduleSelected,
        }),
      )
      setRescheduleTarget(null)
      setRescheduleSelected(null)
      setSuccess(
        wasPaid
          ? 'Cita reprogramada correctamente. Se conserva el servicio y el importe pagado.'
          : 'Cita reprogramada correctamente. Se aplicó el precio vigente del servicio.',
      )
      reload()
    } catch (requestError) {
      setRescheduleError(
        requestError instanceof ApiError
          ? requestError.message
          : 'No se pudo reprogramar la cita. Inténtalo de nuevo.',
      )
      reload()
    } finally {
      setRescheduleSaving(false)
    }
  }

  async function handleExport(format: 'pdf' | 'xlsx') {
    setExporting(format)
    setError(null)
    setSuccess(null)
    try {
      await withAuth((token) => downloadAdminAppointmentsReport(token, format, activeFilters))
      setSuccess(`Reporte ${format === 'pdf' ? 'PDF' : 'Excel'} generado con los filtros activos.`)
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : 'No se pudo generar el reporte. Inténtalo de nuevo.',
      )
    } finally {
      setExporting(null)
    }
  }

  const renderActions = (appointment: AdminAppointment) => {
    const message = `Hola ${appointment.clientName}, te recordamos tu cita de ${appointment.serviceName} en FisioMarca el ${formatDateInputLong(
      limaDateInputFromUtc(appointment.startUtc),
    )} de ${limaTime(appointment.startUtc)} a ${limaTime(appointment.endUtc)}. ¡Te esperamos!`

    if (confirmingCancelId === appointment.id) {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-red-700">
            {appointment.status === 'PendientePago' ? '¿Cancelar reserva pendiente?' : '¿Cancelar cita?'}
          </span>
          <button
            type="button"
            disabled={cancellingId === appointment.id}
            onClick={() => void handleCancel(appointment.id)}
            className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700 disabled:opacity-60"
          >
            {cancellingId === appointment.id ? 'Cancelando…' : 'Sí, cancelar'}
          </button>
          <button
            type="button"
            onClick={() => setConfirmingCancelId(null)}
            className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-bold text-muted transition hover:text-ink"
          >
            No
          </button>
        </div>
      )
    }

    return (
      <div className="flex flex-wrap gap-2">
        {appointment.canReschedule && (
          <button
            type="button"
            onClick={() => openReschedule(appointment)}
            className="admin-action-reprogram v2-btn v2-btn-outline-dark v2-btn-sm"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Reprogramar
          </button>
        )}
        {appointment.canAttend && (
          <button
            type="button"
            disabled={attendingId === appointment.id}
            onClick={() => void handleAttend(appointment.id)}
            className="v2-btn v2-btn-blue v2-btn-sm"
          >
            {attendingId === appointment.id ? (
              <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Marcar atendida
          </button>
        )}
        {appointment.canCancel && (
          <button
            type="button"
            onClick={() => {
              setConfirmingCancelId(appointment.id)
              setSuccess(null)
              setError(null)
            }}
            className="v2-btn v2-btn-sm border border-line bg-white text-muted hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <CalendarX2 className="h-3.5 w-3.5" aria-hidden="true" />
            Cancelar
          </button>
        )}
        {appointment.status === 'Programada' && appointment.clientPhone && (
          <a
            href={whatsAppUrlForPhone(appointment.clientPhone, message)}
            target="_blank"
            rel="noopener noreferrer"
            className="admin-action-whatsapp v2-btn v2-btn-sm border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Avisar por WhatsApp
          </a>
        )}
        {!appointment.canCancel && !appointment.canAttend && (
          <span className="text-xs font-semibold text-muted">Sin acciones pendientes</span>
        )}
      </div>
    )
  }

  const selectedRescheduleSlot =
    rescheduleAvailability?.slots.find(
      (slot) => slot.startTime === rescheduleSelected && slot.available,
    ) ?? null

  return (
    <div>
      <div className="space-y-6">
      <header>
        <span className="v2-eyebrow text-electric">Agenda</span>
        <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] text-ink sm:text-4xl">
          Reservas
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Visualiza, filtra y gestiona todas las reservas registradas, incluidas las que están
          pendientes de pago. Puedes reprogramar, cancelar (con devolución automática si había
          pago), marcar como atendida o avisar por WhatsApp.
        </p>
      </header>

          {/* Filtros */}
          <div className="rounded-[2rem] border border-line bg-white p-5 shadow-[0_28px_60px_-38px_rgba(3,15,43,0.35)] sm:p-6">
            <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-2">
                <label htmlFor="reservations-from" className="v2-label">
                  Desde
                </label>
                <input
                  id="reservations-from"
                  type="date"
                  value={from}
                  max={to || undefined}
                  onChange={(event) => {
                    setFrom(event.target.value)
                    setPage(1)
                  }}
                  className="v2-input"
                />
              </div>
              <div className="lg:col-span-2">
                <label htmlFor="reservations-to" className="v2-label">
                  Hasta
                </label>
                <input
                  id="reservations-to"
                  type="date"
                  value={to}
                  min={from || undefined}
                  onChange={(event) => {
                    setTo(event.target.value)
                    setPage(1)
                  }}
                  className="v2-input"
                />
              </div>
              <div className="lg:col-span-2">
                <label htmlFor="reservations-status" className="v2-label">
                  Estado
                </label>
                <select
                  id="reservations-status"
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value)
                    setPage(1)
                  }}
                  className="v2-input"
                >
                  <option value="">Todos</option>
                  <option value="PendientePago">Pendiente de pago</option>
                  <option value="Programada">Programada</option>
                  <option value="Atendida">Atendida</option>
                  <option value="Cancelada">Cancelada</option>
                </select>
              </div>
              <div className="lg:col-span-3">
                <label htmlFor="reservations-service" className="v2-label">
                  Servicio
                </label>
                <select
                  id="reservations-service"
                  value={serviceFilter}
                  onChange={(event) => {
                    setServiceFilter(event.target.value)
                    setPage(1)
                  }}
                  className="v2-input"
                >
                  <option value="">Todos</option>
                  {services.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="lg:col-span-3">
                <label htmlFor="reservations-search" className="v2-label">
                  Cliente o servicio
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="reservations-search"
                    type="search"
                    value={searchText}
                    onChange={(event) => setSearchText(event.target.value)}
                    placeholder="Nombre, correo o servicio…"
                    className="v2-input pl-11"
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-muted">
                {loading && (
                  <LoaderCircle className="h-4 w-4 animate-spin text-electric" aria-hidden="true" />
                )}
                <span>
                  {data
                    ? `${data.totalItems} ${data.totalItems === 1 ? 'cita' : 'citas'} · ${formatDateInputLong(data.from)} al ${formatDateInputLong(data.to)}`
                    : 'Cargando reservas…'}
                </span>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-bold text-electric underline decoration-electric/30 underline-offset-4 transition hover:decoration-electric"
                >
                  Limpiar filtros
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={exporting !== null || loading}
                  onClick={() => void handleExport('pdf')}
                  title="Incluye todas las citas filtradas, no solo la página visible"
                  className="v2-btn v2-btn-outline-dark v2-btn-sm"
                >
                  {exporting === 'pdf' ? (
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Exportar PDF
                </button>
                <button
                  type="button"
                  disabled={exporting !== null || loading}
                  onClick={() => void handleExport('xlsx')}
                  title="Incluye todas las citas filtradas, no solo la página visible"
                  className="v2-btn v2-btn-blue v2-btn-sm"
                >
                  {exporting === 'xlsx' ? (
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Exportar Excel
                </button>
              </div>
            </div>
          </div>

          {success && <FormAlert tone="success">{success}</FormAlert>}
          {error && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex-1">
                <FormAlert tone="error">{error}</FormAlert>
              </div>
              <button
                type="button"
                onClick={() => {
                  setError(null)
                  reload()
                }}
                className="v2-btn v2-btn-outline-dark v2-btn-sm"
              >
                Reintentar
              </button>
            </div>
          )}

          {loading && !data ? (
            <div className="flex items-center justify-center gap-2.5 rounded-[2rem] border border-line bg-white px-6 py-16 text-sm font-semibold text-muted">
              <LoaderCircle className="h-5 w-5 animate-spin text-electric" aria-hidden="true" />
              Cargando reservas…
            </div>
          ) : appointments.length === 0 ? (
            <div className="flex flex-col items-center rounded-[2rem] border border-line bg-white px-6 py-16 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-electric/10 text-electric">
                <CalendarX2 className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-2xl font-extrabold tracking-[-0.03em] text-ink">
                No hay reservas con estos filtros
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
                Prueba ampliando el rango de fechas o limpiando los filtros de estado, servicio o
                búsqueda.
              </p>
              <button type="button" onClick={clearFilters} className="v2-btn v2-btn-blue v2-btn-sm mt-6">
                Limpiar filtros
              </button>
            </div>
          ) : (
            <div className={`transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`} aria-busy={loading}>
              {/* Tabla escritorio */}
              <div className="hidden overflow-hidden rounded-[2rem] border border-line bg-white shadow-[0_28px_60px_-38px_rgba(3,15,43,0.35)] lg:block">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[980px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="bg-mist/70 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
                        <th className="px-5 py-4">Fecha y hora</th>
                        <th className="px-5 py-4">Cliente</th>
                        <th className="px-5 py-4">Servicio</th>
                        <th className="px-5 py-4">Estado</th>
                        <th className="px-5 py-4 text-right">Precio</th>
                        <th className="px-5 py-4">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {appointments.map((appointment) => (
                        <tr key={appointment.id} className="align-top">
                          <td className="whitespace-nowrap px-5 py-4">
                            <p className="font-extrabold text-ink">
                              {displayDate(appointment.startUtc)}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-muted">
                              <Clock3 className="h-3.5 w-3.5 text-electric" aria-hidden="true" />
                              {limaTimeRange(appointment.startUtc, appointment.endUtc)}
                            </p>
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-bold text-ink">{appointment.clientName}</p>
                            <p className="mt-0.5 text-xs text-muted">{appointment.clientEmail}</p>
                            {appointment.clientPhone && (
                              <p className="mt-0.5 text-xs text-muted">{appointment.clientPhone}</p>
                            )}
                            {appointment.notes && (
                              <p className="mt-1.5 max-w-[16rem] text-xs italic leading-relaxed text-muted">
                                “{appointment.notes}”
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-semibold text-ink">{appointment.serviceName}</p>
                            <p className="mt-0.5 text-xs text-muted">Cita #{appointment.id}</p>
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-block rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.06em] ${statusStyles[appointment.status]}`}
                            >
                              {appointment.status}
                            </span>
                            {(appointment.paymentStatus || appointment.paymentReference) && (
                              <div className="mt-2 space-y-1 text-xs font-semibold text-muted">
                                {appointment.paymentStatus && (
                                  <span
                                    className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.06em] ${paymentStatusStyles[appointment.paymentStatus]}`}
                                  >
                                    {paymentStatusLabels[appointment.paymentStatus]}
                                  </span>
                                )}
                                {appointment.paymentReference && (
                                  <p className="break-all">Ref. {appointment.paymentReference}</p>
                                )}
                                {appointment.refundedAmount > 0 && (
                                  <p className="text-sky-700">
                                    Reembolsado: {formatSoles(appointment.refundedAmount)}
                                  </p>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-4 text-right font-extrabold text-ink">
                            {formatSoles(appointment.servicePrice)}
                          </td>
                          <td className="px-5 py-4">{renderActions(appointment)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tarjetas móvil */}
              <div className="space-y-3 lg:hidden">
                {appointments.map((appointment) => (
                  <article
                    key={appointment.id}
                    className="rounded-[1.7rem] border border-line bg-white p-5 shadow-[0_24px_55px_-42px_rgba(3,15,43,0.45)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.08em] text-electric">
                          {displayDate(appointment.startUtc)}
                        </p>
                        <h2 className="mt-1 text-lg font-extrabold leading-tight tracking-[-0.02em] text-ink">
                          {appointment.clientName}
                        </h2>
                        <p className="mt-0.5 text-xs text-muted">{appointment.clientEmail}</p>
                        {appointment.clientPhone && (
                          <p className="text-xs text-muted">{appointment.clientPhone}</p>
                        )}
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.06em] ${statusStyles[appointment.status]}`}
                      >
                        {appointment.status}
                      </span>
                    </div>

                    <div className="mt-4 rounded-[1.2rem] bg-mist px-4 py-3 text-sm">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-bold text-ink">{appointment.serviceName}</p>
                        <p className="font-extrabold text-ink">
                          {formatSoles(appointment.servicePrice)}
                        </p>
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-muted">
                        <CalendarDays className="h-3.5 w-3.5 text-electric" aria-hidden="true" />
                        {limaTimeRange(appointment.startUtc, appointment.endUtc)} · Cita #
                        {appointment.id}
                      </p>
                      {appointment.notes && (
                        <p className="mt-2 text-xs italic leading-relaxed text-muted">
                          “{appointment.notes}”
                        </p>
                      )}
                      {(appointment.paymentStatus || appointment.paymentReference) && (
                        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-line pt-2 text-xs font-semibold text-muted">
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
                          {appointment.refundedAmount > 0 && (
                            <span className="text-sky-700">
                              Reembolsado: {formatSoles(appointment.refundedAmount)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-4">{renderActions(appointment)}</div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {data && data.totalItems > 0 && (
            <Pagination
              page={data.page}
              pageSize={data.pageSize}
              totalItems={data.totalItems}
              onPageChange={setPage}
              itemLabel={['cita', 'citas']}
              disabled={loading}
            />
          )}
      </div>
      {rescheduleTarget && (
        <div
          className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-navy-deep/70 p-4 backdrop-blur-sm sm:items-center"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeReschedule()
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-reschedule-title"
            className="my-6 w-full max-w-3xl rounded-[2rem] border border-line bg-white p-6 shadow-[0_40px_90px_-30px_rgba(3,15,43,0.8)] sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="v2-eyebrow text-electric">Reprogramar cita</span>
                <h2
                  id="admin-reschedule-title"
                  className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-ink"
                >
                  {rescheduleTarget.serviceName}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {rescheduleTarget.clientName} · cita #{rescheduleTarget.id}.{' '}
                  {isPaidStatus(rescheduleTarget.paymentStatus)
                    ? 'Se conserva el servicio y el importe pagado; solo cambia la fecha y hora.'
                    : 'Se aplica el precio vigente del servicio.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeReschedule}
                aria-label="Cerrar reprogramación"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-muted transition hover:border-ink/20 hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-5">
                <label htmlFor="admin-reschedule-date" className="v2-label">
                  Nueva fecha
                </label>
                <input
                  id="admin-reschedule-date"
                  type="date"
                  value={rescheduleDate}
                  min={today}
                  onChange={(event) => setRescheduleDate(event.target.value)}
                  className="v2-input"
                />
              </div>
              <p className="text-xs leading-relaxed text-muted sm:col-span-7">
                Atendemos de lunes a viernes, de 7:00 a.m. a 7:00 p.m. Los feriados nacionales están
                bloqueados.
              </p>
            </div>

            <div className="mt-5 border-t border-line pt-5">
              {rescheduleLoading ? (
                <div className="flex items-center gap-2.5 rounded-[1.3rem] bg-mist px-4 py-4 text-sm font-semibold text-muted">
                  <LoaderCircle className="h-4 w-4 animate-spin text-electric" aria-hidden="true" />
                  Consultando disponibilidad…
                </div>
              ) : rescheduleError ? (
                <div className="flex items-center gap-2 rounded-[1.3rem] border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-semibold text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {rescheduleError}
                </div>
              ) : rescheduleAvailability && !rescheduleAvailability.isOpen ? (
                <div className="rounded-[1.3rem] bg-mist px-4 py-4 text-sm font-semibold text-muted">
                  {rescheduleAvailability.closedMessage ?? 'No hay atención disponible para esa fecha.'}
                </div>
              ) : rescheduleAvailability &&
                rescheduleAvailability.slots.every((slot) => !slot.available) ? (
                <div className="rounded-[1.3rem] bg-mist px-4 py-4 text-sm font-semibold text-muted">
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
              <p className="mt-4 rounded-[1.2rem] bg-electric/[0.06] px-4 py-3 text-sm font-semibold text-ink">
                Nueva cita: {formatDateInputLong(rescheduleDate)} ·{' '}
                {selectedRescheduleSlot.startTime} – {selectedRescheduleSlot.endTime}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-line pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeReschedule}
                disabled={rescheduleSaving}
                className="v2-btn v2-btn-outline-dark"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!selectedRescheduleSlot || rescheduleSaving || rescheduleLoading}
                onClick={() => void handleReschedule()}
                className="v2-btn v2-btn-blue"
              >
                {rescheduleSaving ? (
                  <>
                    <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Guardando…
                  </>
                ) : (
                  'Guardar nueva fecha'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
