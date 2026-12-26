import {
  AlertCircle,
  ArrowUpRight,
  Award,
  BarChart3,
  CalendarDays,
  CalendarX2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  LoaderCircle,
  LogOut,
  MessageCircle,
  RefreshCw,
  Wallet,
  XCircle,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Reveal } from '../components/ui/Reveal'
import { useAuth } from '../context/auth-context'
import {
  buildMonthGrid,
  eachDayInRange,
  formatMonthLabel,
  formatRangeLabel,
  isValidDateInput,
  monthRangeLima,
  rangeForPreset,
  shiftMonth,
  type DateRange,
  type RangePreset,
} from '../lib/adminDates'
import { getDashboard } from '../lib/adminApi'
import {
  formatDateInputLong,
  limaDateInputFromUtc,
  limaTime,
  limaTimeRange,
  todayLimaInput,
} from '../lib/appointments'
import { ApiError } from '../lib/authApi'
import { whatsAppUrlForPhone } from '../lib/constants'
import { formatSoles } from '../lib/format'
import type { DashboardData, DashboardDay } from '../types/admin'

const rangePresets: { value: RangePreset; label: string }[] = [
  { value: 'today', label: 'Hoy' },
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
  { value: 'custom', label: 'Personalizado' },
]

const weekdayLabels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const MAX_RANGE_DAYS = 366

function formatCurrency(amount: number): string {
  const value = new Intl.NumberFormat('es-PE', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
  return `S/ ${value}`
}

function formatPercent(value: number): string {
  const rounded = Math.round(value * 10) / 10
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)} %`
}

function percentOf(part: number, total: number): string {
  if (total === 0) return '0 %'
  return formatPercent((part * 100) / total)
}

function shortDayLabel(date: string, sameMonth: boolean): string {
  return sameMonth
    ? String(Number(date.slice(8, 10)))
    : `${Number(date.slice(8, 10))}/${Number(date.slice(5, 7))}`
}

function daysBetween(from: string, to: string): number {
  const [fy, fm, fd] = from.split('-').map(Number)
  const [ty, tm, td] = to.split('-').map(Number)
  return Math.round(
    (Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000,
  )
}

export function AdminHomePage() {
  const { user, withAuth, logout } = useAuth()
  const navigate = useNavigate()

  const today = todayLimaInput()
  const initialRange = monthRangeLima(today)

  const [preset, setPreset] = useState<RangePreset>('month')
  const [range, setRange] = useState<DateRange>(initialRange)
  const [customFrom, setCustomFrom] = useState(initialRange.from)
  const [customTo, setCustomTo] = useState(initialRange.to)
  const [customError, setCustomError] = useState<string | null>(null)
  const [calendarMonth, setCalendarMonth] = useState(today.slice(0, 7))
  const [reloadKey, setReloadKey] = useState(0)
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    withAuth((token) => getDashboard(token, { from: range.from, to: range.to, month: calendarMonth }))
      .then((result) => {
        if (!active) return
        setData(result)
        setError(null)
        setLoading(false)
      })
      .catch((requestError: unknown) => {
        if (!active) return
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : 'No se pudo cargar el dashboard. Inténtalo de nuevo.',
        )
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [range.from, range.to, calendarMonth, reloadKey, withAuth])

  const chartDays = useMemo(() => {
    if (!data) return []
    const byDate = new Map(data.bookingsByDay.map((day) => [day.date, day]))
    const allDays = eachDayInRange({ from: data.from, to: data.to })

    if (allDays.length <= 45) {
      return allDays.map<DashboardDay>(
        (date) =>
          byDate.get(date) ?? { date, total: 0, scheduled: 0, attended: 0, cancelled: 0 },
      )
    }

    return data.bookingsByDay
  }, [data])

  if (!user) {
    return null
  }

  const firstName = user.fullName.split(' ')[0] || user.fullName
  const summary = data?.summary
  const maxDayTotal = Math.max(1, ...chartDays.map((day) => day.total))
  const maxTopService = Math.max(1, ...(data?.topServices.map((service) => service.total) ?? [1]))
  const chartSameMonth = Boolean(data && data.from.slice(0, 7) === data.to.slice(0, 7))
  const calendarCells = data ? buildMonthGrid(data.calendarMonth) : []
  const calendarByDate = new Map((data?.calendar ?? []).map((day) => [day.date, day]))
  const rangeLabel = formatRangeLabel(range)
  const hasChartData = chartDays.some((day) => day.total > 0)

  function selectPreset(next: RangePreset) {
    setCustomError(null)
    if (next === 'custom') {
      setPreset('custom')
      setCustomFrom(range.from)
      setCustomTo(range.to)
      return
    }

    const nextRange = rangeForPreset(next, today)
    setPreset(next)
    setRange(nextRange)
    setCalendarMonth(nextRange.from.slice(0, 7))
  }

  function applyCustomRange() {
    if (!isValidDateInput(customFrom) || !isValidDateInput(customTo)) {
      setCustomError('Elige una fecha "desde" y una fecha "hasta" válidas.')
      return
    }

    if (customFrom > customTo) {
      setCustomError('La fecha "desde" no puede ser posterior a la fecha "hasta".')
      return
    }

    if (daysBetween(customFrom, customTo) > MAX_RANGE_DAYS) {
      setCustomError(`El rango no puede superar los ${MAX_RANGE_DAYS} días.`)
      return
    }

    setCustomError(null)
    setRange({ from: customFrom, to: customTo })
    setCalendarMonth(customFrom.slice(0, 7))
  }

  async function handleLogout() {
    navigate('/', { replace: true })
    await logout()
  }

  return (
    <div className="bg-mist">
      <section className="relative overflow-hidden bg-navy pb-16 pt-36 text-white lg:pt-44">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full bg-electric/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-electric/10 blur-3xl"
        />
        <div className="v2-container relative">
          <Reveal>
            <span className="v2-chip border border-white/20 bg-white/10 text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-electric-soft" aria-hidden="true" />
              Panel de administración
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-[-0.045em] sm:text-5xl lg:text-6xl">
              Hola, {firstName}.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70">
              Este es el resumen de la agenda, los ingresos y la actividad de la clínica para el
              rango que elijas.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <span className="v2-btn v2-btn-white v2-btn-sm">Dashboard</span>
              <Link to="/" className="v2-btn v2-btn-outline-light v2-btn-sm">
                Ver la web pública
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="v2-btn v2-btn-outline-light v2-btn-sm"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Cerrar sesión
              </button>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="relative z-10 pb-24 pt-10">
        <div className="v2-container space-y-6">
          {/* Selector de rango */}
          <div className="rounded-[2rem] border border-line bg-white p-5 shadow-[0_28px_60px_-38px_rgba(3,15,43,0.35)] sm:p-6">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <span className="v2-eyebrow text-electric">Rango de análisis</span>
                <p className="mt-1.5 text-lg font-extrabold tracking-[-0.02em] text-ink sm:text-xl">
                  {rangeLabel}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="flex flex-wrap gap-1.5 rounded-full border border-line bg-mist p-1"
                  role="group"
                  aria-label="Elegir rango de fechas"
                >
                  {rangePresets.map((option) => {
                    const active = preset === option.value
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => selectPreset(option.value)}
                        className={`rounded-full px-4 py-2 text-xs font-bold transition sm:text-[0.8rem] ${
                          active
                            ? 'bg-electric text-white shadow-[0_10px_22px_-12px_rgba(31,91,255,0.9)]'
                            : 'text-muted hover:bg-white hover:text-ink'
                        }`}
                      >
                        {option.label}
                      </button>
                    )
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setReloadKey((value) => value + 1)}
                  aria-label="Actualizar dashboard"
                  title="Actualizar"
                  className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-muted transition hover:border-electric/40 hover:text-electric"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            {preset === 'custom' && (
              <div className="mt-5 border-t border-line pt-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                  <div>
                    <label htmlFor="dashboard-from" className="v2-label">
                      Desde
                    </label>
                    <input
                      id="dashboard-from"
                      type="date"
                      value={customFrom}
                      max={customTo || undefined}
                      onChange={(event) => {
                        setCustomFrom(event.target.value)
                        setCustomError(null)
                      }}
                      className="v2-input sm:w-48"
                    />
                  </div>
                  <div>
                    <label htmlFor="dashboard-to" className="v2-label">
                      Hasta
                    </label>
                    <input
                      id="dashboard-to"
                      type="date"
                      value={customTo}
                      min={customFrom || undefined}
                      onChange={(event) => {
                        setCustomTo(event.target.value)
                        setCustomError(null)
                      }}
                      className="v2-input sm:w-48"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={applyCustomRange}
                    className="v2-btn v2-btn-blue v2-btn-sm"
                  >
                    Aplicar rango
                  </button>
                </div>
                {customError && (
                  <p role="alert" className="mt-3 flex items-center gap-2 text-sm font-semibold text-red-600">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {customError}
                  </p>
                )}
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-[1.6rem] border border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-700"
            >
              <span className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {error}
              </span>
              <button
                type="button"
                onClick={() => setReloadKey((value) => value + 1)}
                className="v2-btn v2-btn-outline-dark v2-btn-sm"
              >
                Reintentar
              </button>
            </div>
          )}

          {!data && loading ? (
            <div className="flex items-center justify-center gap-2.5 rounded-[2rem] border border-line bg-white px-6 py-20 text-sm font-semibold text-muted">
              <LoaderCircle className="h-5 w-5 animate-spin text-electric" aria-hidden="true" />
              Cargando indicadores…
            </div>
          ) : data && summary ? (
            <div
              aria-busy={loading}
              className={`space-y-6 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}
            >
              {/* KPIs principales */}
              <div className="grid gap-5 lg:grid-cols-12">
                <Reveal className="lg:col-span-5">
                  <div className="relative h-full overflow-hidden rounded-[2rem] bg-navy p-6 text-white shadow-[0_28px_60px_-32px_rgba(3,15,43,0.8)] sm:p-7">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-electric/35 blur-3xl"
                    />
                    <div className="relative">
                      <div className="flex items-center justify-between gap-3">
                        <span className="v2-eyebrow text-electric-soft">Ingresos (S/)</span>
                        <span className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-electric-soft">
                          <Wallet className="h-5 w-5" aria-hidden="true" />
                        </span>
                      </div>
                      <p className="mt-5 text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">
                        {formatCurrency(summary.revenue)}
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-white/65">
                        Suma de {summary.attended}{' '}
                        {summary.attended === 1 ? 'cita atendida' : 'citas atendidas'} en el rango.
                        Las citas programadas y canceladas no suman.
                      </p>
                    </div>
                  </div>
                </Reveal>

                <Reveal delay={0.06} className="lg:col-span-3">
                  <div className="flex h-full flex-col rounded-[2rem] border border-line bg-white p-6 shadow-[0_28px_60px_-38px_rgba(3,15,43,0.35)]">
                    <div className="flex items-center justify-between gap-3">
                      <span className="v2-label mb-0">Citas totales</span>
                      <span className="grid h-10 w-10 place-items-center rounded-full bg-electric/10 text-electric">
                        <CalendarDays className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <p className="mt-4 text-4xl font-extrabold tracking-[-0.04em] text-ink">
                      {summary.totalAppointments}
                    </p>
                    <p className="mt-auto pt-3 text-xs font-semibold text-muted">
                      {summary.totalAppointments === 0
                        ? 'Sin citas en el rango'
                        : `${summary.scheduled} programadas · ${summary.attended} atendidas`}
                    </p>
                  </div>
                </Reveal>

                <Reveal delay={0.12} className="lg:col-span-4">
                  <div className="flex h-full flex-col rounded-[2rem] border border-line bg-white p-6 shadow-[0_28px_60px_-38px_rgba(3,15,43,0.35)]">
                    <div className="flex items-center justify-between gap-3">
                      <span className="v2-label mb-0">Tasa de cancelación</span>
                      <span className="grid h-10 w-10 place-items-center rounded-full bg-red-50 text-red-500">
                        <CalendarX2 className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <p className="mt-4 text-4xl font-extrabold tracking-[-0.04em] text-ink">
                      {formatPercent(summary.cancellationRate)}
                    </p>
                    <div className="mt-auto space-y-2 pt-3">
                      <div className="h-2 overflow-hidden rounded-full bg-mist">
                        <div
                          className="h-full rounded-full bg-red-500"
                          style={{ width: `${Math.min(100, summary.cancellationRate)}%` }}
                        />
                      </div>
                      <p className="text-xs font-semibold text-muted">
                        {summary.cancelled} de {summary.totalAppointments}{' '}
                        {summary.totalAppointments === 1 ? 'cita cancelada' : 'citas canceladas'}
                      </p>
                    </div>
                  </div>
                </Reveal>
              </div>

              {/* Estados */}
              <div className="grid gap-5 sm:grid-cols-3">
                {[
                  {
                    label: 'Programadas',
                    value: summary.scheduled,
                    icon: Clock3,
                    accent: 'bg-electric/10 text-electric',
                    bar: 'bg-electric',
                  },
                  {
                    label: 'Atendidas',
                    value: summary.attended,
                    icon: CheckCircle2,
                    accent: 'bg-emerald-50 text-emerald-600',
                    bar: 'bg-emerald-500',
                  },
                  {
                    label: 'Canceladas',
                    value: summary.cancelled,
                    icon: XCircle,
                    accent: 'bg-red-50 text-red-500',
                    bar: 'bg-red-500',
                  },
                ].map((item) => {
                  const Icon = item.icon
                  const share =
                    summary.totalAppointments === 0
                      ? 0
                      : (item.value * 100) / summary.totalAppointments
                  return (
                    <div
                      key={item.label}
                      className="rounded-[2rem] border border-line bg-white p-6 shadow-[0_28px_60px_-38px_rgba(3,15,43,0.35)]"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="v2-label mb-0">{item.label}</span>
                        <span className={`grid h-10 w-10 place-items-center rounded-full ${item.accent}`}>
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>
                      <div className="mt-4 flex items-end justify-between gap-4">
                        <p className="text-4xl font-extrabold tracking-[-0.04em] text-ink">
                          {item.value}
                        </p>
                        <span className="pb-1 text-xs font-extrabold text-muted">
                          {percentOf(item.value, summary.totalAppointments)}
                        </span>
                      </div>
                      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-mist">
                        <div
                          className={`h-full rounded-full ${item.bar}`}
                          style={{ width: `${Math.min(100, share)}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Gráficas */}
              <div className="grid gap-6 lg:grid-cols-12">
                <Reveal className="min-w-0 lg:col-span-7">
                  <section
                    className="flex h-full min-w-0 flex-col rounded-[2rem] border border-line bg-white p-6 shadow-[0_28px_60px_-38px_rgba(3,15,43,0.35)] sm:p-7"
                    aria-labelledby="dashboard-daily-title"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2
                          id="dashboard-daily-title"
                          className="text-2xl font-extrabold tracking-[-0.03em] text-ink"
                        >
                          Reservas por día
                        </h2>
                        <p className="mt-1 text-sm text-muted">
                          Citas registradas en cada día del rango.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-3 text-[11px] font-bold text-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-electric" aria-hidden="true" />
                          Programadas
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                          Atendidas
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />
                          Canceladas
                        </span>
                      </div>
                    </div>

                    {!hasChartData ? (
                      <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-[1.6rem] bg-mist px-6 py-12 text-center">
                        <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-electric shadow-sm">
                          <BarChart3 className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <p className="mt-4 font-extrabold text-ink">Sin citas en este rango</p>
                        <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">
                          Cuando haya reservas en las fechas elegidas verás aquí su distribución
                          por día.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-7 w-full max-w-full overflow-x-auto pb-1">
                        <div
                          className="flex h-64 min-w-full items-end gap-1.5 sm:gap-2"
                          role="img"
                          aria-label={`Gráfica de reservas por día: ${chartDays
                            .filter((day) => day.total > 0)
                            .map((day) => `${shortDayLabel(day.date, chartSameMonth)}: ${day.total}`)
                            .join(', ')}`}
                        >
                          {chartDays.map((day) => {
                            const height = (day.total / maxDayTotal) * 100
                            return (
                              <div
                                key={day.date}
                                className="flex h-full min-w-[16px] flex-1 flex-col items-center justify-end gap-2"
                                title={`${formatDateInputLong(day.date)}: ${day.total} ${
                                  day.total === 1 ? 'cita' : 'citas'
                                } (${day.scheduled} programadas, ${day.attended} atendidas, ${
                                  day.cancelled
                                } canceladas)`}
                              >
                                <div className="flex h-48 w-full items-end justify-center">
                                  {day.total > 0 ? (
                                    <div
                                      className="flex w-full max-w-[26px] flex-col-reverse overflow-hidden rounded-t-[0.55rem] transition-all duration-500"
                                      style={{ height: `${Math.max(height, 4)}%` }}
                                    >
                                      {day.scheduled > 0 && (
                                        <div
                                          className="w-full bg-electric"
                                          style={{ flexGrow: day.scheduled }}
                                        />
                                      )}
                                      {day.attended > 0 && (
                                        <div
                                          className="w-full bg-emerald-500"
                                          style={{ flexGrow: day.attended }}
                                        />
                                      )}
                                      {day.cancelled > 0 && (
                                        <div
                                          className="w-full bg-red-500"
                                          style={{ flexGrow: day.cancelled }}
                                        />
                                      )}
                                    </div>
                                  ) : (
                                    <div className="h-1 w-full max-w-[26px] rounded-full bg-line" />
                                  )}
                                </div>
                                <span
                                  className={`text-[10px] font-bold ${
                                    day.total > 0 ? 'text-ink' : 'text-muted/60'
                                  }`}
                                >
                                  {shortDayLabel(day.date, chartSameMonth)}
                                </span>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </section>
                </Reveal>

                <Reveal delay={0.06} className="min-w-0 lg:col-span-5">
                  <section
                    className="flex h-full min-w-0 flex-col rounded-[2rem] border border-line bg-white p-6 shadow-[0_28px_60px_-38px_rgba(3,15,43,0.35)] sm:p-7"
                    aria-labelledby="dashboard-top-services-title"
                  >
                    <div>
                      <h2
                        id="dashboard-top-services-title"
                        className="text-2xl font-extrabold tracking-[-0.03em] text-ink"
                      >
                        Top servicios
                      </h2>
                      <p className="mt-1 text-sm text-muted">
                        Los más reservados en el rango, con sus ingresos por citas atendidas.
                      </p>
                    </div>

                    {data.topServices.length === 0 ? (
                      <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-[1.6rem] bg-mist px-6 py-10 text-center">
                        <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-electric shadow-sm">
                          <Award className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <p className="mt-4 font-extrabold text-ink">Aún no hay servicios reservados</p>
                        <p className="mt-1 max-w-xs text-sm text-muted">
                          El ranking aparecerá en cuanto existan citas en el rango.
                        </p>
                      </div>
                    ) : (
                      <ol className="mt-6 space-y-4">
                        {data.topServices.map((service, index) => (
                          <li key={`${service.serviceId}-${service.serviceName}`}>
                            <div className="flex items-center gap-3">
                              <span
                                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-extrabold ${
                                  index === 0
                                    ? 'bg-electric text-white'
                                    : 'bg-electric/10 text-electric'
                                }`}
                              >
                                {index + 1}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-baseline justify-between gap-3">
                                  <p className="truncate text-sm font-extrabold text-ink">
                                    {service.serviceName}
                                  </p>
                                  <span className="shrink-0 text-xs font-extrabold text-ink">
                                    {service.total} {service.total === 1 ? 'cita' : 'citas'}
                                  </span>
                                </div>
                                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-mist">
                                  <div
                                    className="h-full rounded-full bg-electric"
                                    style={{
                                      width: `${(service.total / maxTopService) * 100}%`,
                                    }}
                                  />
                                </div>
                                <div className="mt-1 flex items-center justify-between gap-3 text-[11px] font-semibold text-muted">
                                  <span>
                                    {service.attended} {service.attended === 1 ? 'atendida' : 'atendidas'}
                                  </span>
                                  <span>{formatSoles(service.revenue)}</span>
                                </div>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>
                </Reveal>
              </div>

              {/* Calendario y próximas 24 horas */}
              <div className="grid gap-6 lg:grid-cols-12">
                <Reveal className="min-w-0 lg:col-span-7">
                  <section
                    className="min-w-0 rounded-[2rem] border border-line bg-white p-6 shadow-[0_28px_60px_-38px_rgba(3,15,43,0.35)] sm:p-7"
                    aria-labelledby="dashboard-calendar-title"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2
                          id="dashboard-calendar-title"
                          className="text-2xl font-extrabold tracking-[-0.03em] text-ink"
                        >
                          Calendario
                        </h2>
                        <p className="mt-1 text-sm font-semibold text-electric">
                          {formatMonthLabel(data.calendarMonth)}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setCalendarMonth((month) => shiftMonth(month, -1))}
                          aria-label="Mes anterior"
                          className="grid h-10 w-10 place-items-center rounded-full border border-line text-muted transition hover:border-electric/40 hover:text-electric"
                        >
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCalendarMonth((month) => shiftMonth(month, 1))}
                          aria-label="Mes siguiente"
                          className="grid h-10 w-10 place-items-center rounded-full border border-line text-muted transition hover:border-electric/40 hover:text-electric"
                        >
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-6 grid grid-cols-7 gap-1.5 text-center">
                      {weekdayLabels.map((label) => (
                        <span
                          key={label}
                          className="pb-1 text-[10px] font-bold uppercase tracking-[0.08em] text-muted/70 sm:text-[11px]"
                        >
                          {label}
                        </span>
                      ))}
                      {calendarCells.map((cell, index) => {
                        if (!cell.date || !cell.day) {
                          return <span key={`empty-${index}`} aria-hidden="true" />
                        }

                        const day = calendarByDate.get(cell.date)
                        const isToday = cell.date === today
                        const isWeekend = index % 7 >= 5
                        const label = day
                          ? `${formatDateInputLong(cell.date)}: ${day.total} ${
                              day.total === 1 ? 'cita' : 'citas'
                            } (${day.scheduled} programadas, ${day.attended} atendidas, ${
                              day.cancelled
                            } canceladas)`
                          : `${formatDateInputLong(cell.date)}: sin citas`

                        return (
                          <div
                            key={cell.date}
                            title={label}
                            aria-label={label}
                            className={`flex min-h-[64px] flex-col rounded-[0.9rem] p-1.5 text-left sm:min-h-[78px] sm:rounded-[1.1rem] sm:p-2.5 ${
                              day
                                ? 'border border-line bg-white shadow-[0_10px_24px_-20px_rgba(3,15,43,0.4)]'
                                : isWeekend
                                  ? 'bg-mist/50'
                                  : 'bg-mist/80'
                            } ${isToday ? 'ring-2 ring-electric ring-offset-1' : ''}`}
                          >
                            <span
                              className={`text-xs font-extrabold sm:text-sm ${
                                isToday
                                  ? 'text-electric'
                                  : day
                                    ? 'text-ink'
                                    : 'text-muted/70'
                              }`}
                            >
                              {cell.day}
                            </span>
                            {day && (
                              <span className="mt-auto flex flex-wrap items-center gap-1">
                                {day.scheduled > 0 && (
                                  <span
                                    className="h-1.5 w-1.5 rounded-full bg-electric"
                                    aria-hidden="true"
                                  />
                                )}
                                {day.attended > 0 && (
                                  <span
                                    className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                                    aria-hidden="true"
                                  />
                                )}
                                {day.cancelled > 0 && (
                                  <span
                                    className="h-1.5 w-1.5 rounded-full bg-red-500"
                                    aria-hidden="true"
                                  />
                                )}
                                <span className="text-[10px] font-extrabold text-ink sm:text-[11px]">
                                  {day.total}
                                </span>
                              </span>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    <div className="mt-5 flex flex-wrap gap-4 border-t border-line pt-4 text-[11px] font-bold text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-electric" aria-hidden="true" />
                        Programadas
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                        Atendidas
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />
                        Canceladas
                      </span>
                    </div>
                  </section>
                </Reveal>

                <Reveal delay={0.06} className="min-w-0 lg:col-span-5">
                  <section
                    className="flex h-full min-w-0 flex-col rounded-[2rem] border border-line bg-white p-6 shadow-[0_28px_60px_-38px_rgba(3,15,43,0.35)] sm:p-7"
                    aria-labelledby="dashboard-upcoming-title"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h2
                          id="dashboard-upcoming-title"
                          className="text-2xl font-extrabold tracking-[-0.03em] text-ink"
                        >
                          Próximas 24 horas
                        </h2>
                        <p className="mt-1 text-sm text-muted">
                          Citas programadas que empezarán pronto.
                        </p>
                      </div>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-electric/10 text-electric">
                        <Clock3 className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>

                    {data.upcomingNext24Hours.length === 0 ? (
                      <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-[1.6rem] bg-mist px-6 py-12 text-center">
                        <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-electric shadow-sm">
                          <Clock3 className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <p className="mt-4 font-extrabold text-ink">
                          No hay citas en las próximas 24 horas
                        </p>
                        <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted">
                          Las nuevas reservas programadas aparecerán aquí automáticamente.
                        </p>
                      </div>
                    ) : (
                      <ul className="mt-6 space-y-3">
                        {data.upcomingNext24Hours.map((appointment) => {
                          const message = `Hola ${appointment.clientName}, te recordamos tu cita de ${appointment.serviceName} en FisioMarca el ${formatDateInputLong(
                            limaDateInputFromUtc(appointment.startUtc),
                          )} de ${limaTime(appointment.startUtc)} a ${limaTime(
                            appointment.endUtc,
                          )}. ¡Te esperamos!`

                          return (
                            <li
                              key={appointment.id}
                              className="rounded-[1.4rem] border border-line bg-mist/60 p-4"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-extrabold text-ink">
                                    {appointment.clientName}
                                  </p>
                                  <p className="mt-0.5 truncate text-sm font-semibold text-muted">
                                    {appointment.serviceName}
                                  </p>
                                </div>
                                <span className="shrink-0 rounded-full bg-electric/10 px-3 py-1 text-[11px] font-extrabold text-electric">
                                  {limaTime(appointment.startUtc)}
                                </span>
                              </div>
                              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-muted">
                                <span className="inline-flex items-center gap-1.5">
                                  <CalendarDays className="h-3.5 w-3.5 text-electric" aria-hidden="true" />
                                  {formatDateInputLong(limaDateInputFromUtc(appointment.startUtc))}
                                </span>
                                <span>
                                  {limaTimeRange(appointment.startUtc, appointment.endUtc)} ·{' '}
                                  {formatSoles(appointment.servicePrice)}
                                </span>
                              </div>
                              {appointment.clientPhone && (
                                <a
                                  href={whatsAppUrlForPhone(appointment.clientPhone, message)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-100"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                  Avisar por WhatsApp
                                </a>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </section>
                </Reveal>
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  )
}
