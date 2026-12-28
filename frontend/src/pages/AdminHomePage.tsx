import type { DatesSetArg, EventClickArg } from '@fullcalendar/core'
import esLocale from '@fullcalendar/core/locales/es'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin from '@fullcalendar/interaction'
import FullCalendar from '@fullcalendar/react'
import timeGridPlugin from '@fullcalendar/timegrid'
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from 'chart.js'
import {
  AlertCircle,
  Award,
  BarChart3,
  CalendarDays,
  CalendarX2,
  CheckCircle2,
  Clock3,
  Coins,
  FileText,
  LoaderCircle,
  MessageCircle,
  RefreshCw,
  Sparkles,
  Wallet,
  X,
  XCircle,
} from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Bar } from 'react-chartjs-2'
import { Link, useNavigate } from 'react-router-dom'
import { CountUp } from '../components/ui/CountUp'
import { useAdminTheme } from '../context/admin-theme'
import { useAuth } from '../context/auth-context'
import {
  eachDayInRange,
  formatRangeLabel,
  isValidDateInput,
  monthRangeLima,
  rangeForPreset,
  type DateRange,
  type RangePreset,
} from '../lib/adminDates'
import { downloadAdminAppointmentsReport, getDashboard } from '../lib/adminApi'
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
import type { DashboardCalendarEvent, DashboardData, DashboardDay } from '../types/admin'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)
ChartJS.defaults.font.family = "'Manrope Variable', Manrope, ui-sans-serif, system-ui, sans-serif"

const rangePresets: { value: RangePreset; label: string }[] = [
  { value: 'today', label: 'Hoy' },
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
  { value: 'custom', label: 'Personalizado' },
]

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
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000)
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

const statusColor: Record<string, string> = {
  Programada: '#1F5BFF',
  Atendida: '#047857',
  Cancelada: '#B91C1C',
}

export function AdminHomePage() {
  const { withAuth } = useAuth()
  const { theme } = useAdminTheme()
  const navigate = useNavigate()
  const calendarRef = useRef<FullCalendar>(null)
  const calendarContainerRef = useRef<HTMLDivElement>(null)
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
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [selectedEvent, setSelectedEvent] = useState<DashboardCalendarEvent | null>(null)

  useEffect(() => {
    let active = true

    withAuth((token) => getDashboard(token, { from: range.from, to: range.to, month: calendarMonth }))
      .then((result) => {
        if (!active) return
        setData(result)
        setError(null)
        setLastUpdated(new Date())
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

  useEffect(() => {
    const api = calendarRef.current?.getApi()
    if (!api) return
    if (monthKey(api.getDate()) !== calendarMonth) {
      api.gotoDate(`${calendarMonth}-01T12:00:00`)
    }
  }, [calendarMonth])

  // FullCalendar agrega atributos ARIA inválidos o vacíos en sus iconos/celdas; los limpiamos
  // para que el calendario sea válido en lectores de pantalla.
  useEffect(() => {
    const container = calendarContainerRef.current
    if (!container) return

    const cleanAccessibility = () => {
      container.querySelectorAll<HTMLElement>('.fc-icon').forEach((icon) => {
        if (icon.getAttribute('aria-hidden') !== 'true') icon.setAttribute('aria-hidden', 'true')
        if (icon.hasAttribute('role')) icon.removeAttribute('role')
      })
      container.querySelectorAll<HTMLElement>('.fc-daygrid-more-link').forEach((link) => {
        if (link.hasAttribute('aria-expanded')) link.removeAttribute('aria-expanded')
        if (link.hasAttribute('aria-controls')) link.removeAttribute('aria-controls')
      })
      container.querySelectorAll<HTMLElement>('.fc-daygrid-day[role="gridcell"]').forEach((cell) => {
        if (cell.hasAttribute('aria-labelledby')) cell.removeAttribute('aria-labelledby')
      })
    }

    cleanAccessibility()
    const observer = new MutationObserver(cleanAccessibility)
    observer.observe(container, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-labelledby', 'aria-expanded', 'aria-controls', 'role', 'aria-hidden'],
    })
    return () => observer.disconnect()
  }, [data])

  useEffect(() => {
    if (!selectedEvent) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedEvent(null)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedEvent])

  const chartDays = useMemo(() => {
    if (!data) return []
    const byDate = new Map(data.bookingsByDay.map((day) => [day.date, day]))
    const allDays = eachDayInRange({ from: data.from, to: data.to })

    if (allDays.length <= 45) {
      return allDays.map<DashboardDay>(
        (date) => byDate.get(date) ?? { date, total: 0, scheduled: 0, attended: 0, cancelled: 0 },
      )
    }

    return data.bookingsByDay
  }, [data])

  const summary = data?.summary
  const chartSameMonth = Boolean(data && data.from.slice(0, 7) === data.to.slice(0, 7))
  const rangeLabel = formatRangeLabel(range)
  const hasChartData = chartDays.some((day) => day.total > 0)
  const topServices = data?.topServices ?? []
  const isDark = theme === 'dark'
  const tickColor = isDark ? '#94A3B8' : '#5B6B88'
  const gridColor = isDark ? 'rgba(148,163,184,0.16)' : '#E3E8F2'
  const axisLabelColor = isDark ? '#E5ECF8' : '#0A1428'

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

  async function handleExportPdf() {
    setExportingPdf(true)
    setExportError(null)
    try {
      await withAuth((token) =>
        downloadAdminAppointmentsReport(token, 'pdf', { from: range.from, to: range.to }),
      )
    } catch (requestError) {
      setExportError(
        requestError instanceof ApiError
          ? requestError.message
          : 'No se pudo generar el PDF. Inténtalo de nuevo.',
      )
    } finally {
      setExportingPdf(false)
    }
  }

  function handleDatesSet(arg: DatesSetArg) {
    const month = monthKey(arg.view.currentStart)
    if (month !== calendarMonth) setCalendarMonth(month)
  }

  function handleEventClick(arg: EventClickArg) {
    const event = arg.event.extendedProps.event as DashboardCalendarEvent | undefined
    if (event) setSelectedEvent(event)
  }

  const calendarEvents = (data?.calendarEvents ?? []).map((event) => ({
    id: String(event.id),
    title: event.serviceName,
    start: event.startUtc,
    end: event.endUtc,
    backgroundColor: statusColor[event.status] ?? '#1F5BFF',
    borderColor: statusColor[event.status] ?? '#1F5BFF',
    textColor: '#ffffff',
    extendedProps: { event },
  }))

  const dailyData: ChartData<'bar'> = {
    labels: chartDays.map((day) => shortDayLabel(day.date, chartSameMonth)),
    datasets: [
      {
        label: 'Programadas',
        data: chartDays.map((day) => day.scheduled),
        backgroundColor: '#1F5BFF',
        stack: 'citas',
        borderRadius: 4,
        maxBarThickness: 28,
      },
      {
        label: 'Atendidas',
        data: chartDays.map((day) => day.attended),
        backgroundColor: '#10B981',
        stack: 'citas',
        borderRadius: 4,
        maxBarThickness: 28,
      },
      {
        label: 'Canceladas',
        data: chartDays.map((day) => day.cancelled),
        backgroundColor: '#EF4444',
        stack: 'citas',
        borderRadius: 4,
        maxBarThickness: 28,
      },
    ],
  }

  const dailyOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 550, easing: 'easeOutQuart' },
    interaction: { mode: 'index', intersect: false },
    onClick: (_event, elements) => {
      if (elements.length === 0) return
      const day = chartDays[elements[0].index]
      if (day) navigate(`/admin/reservas?from=${day.date}&to=${day.date}`)
    },
    onHover: (event, elements) => {
      const target = event.native?.target as HTMLElement | null
      if (target) target.style.cursor = elements.length > 0 ? 'pointer' : 'default'
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#061A4A',
        titleColor: '#FFFFFF',
        bodyColor: '#DCE6FF',
        padding: 12,
        cornerRadius: 12,
        displayColors: true,
        boxPadding: 4,
        callbacks: {
          title: (items) => {
            const index = items[0]?.dataIndex ?? 0
            const date = chartDays[index]?.date
            return date ? formatDateInputLong(date) : ''
          },
          label: (context) => ` ${context.dataset.label}: ${context.parsed.y}`,
          afterBody: () => 'Clic para ver las reservas del día',
        },
      },
    },
    scales: {
      x: {
        stacked: true,
        grid: { display: false },
        border: { display: false },
        ticks: { color: tickColor, font: { size: 11, weight: 700 }, maxRotation: 0, autoSkip: true },
      },
      y: {
        stacked: true,
        beginAtZero: true,
        grid: { color: gridColor },
        border: { display: false },
        ticks: { precision: 0, color: tickColor, font: { size: 11 } },
      },
    },
  }

  const topData: ChartData<'bar'> = {
    labels: topServices.map((service) => service.serviceName),
    datasets: [
      {
        label: 'Citas',
        data: topServices.map((service) => service.total),
        backgroundColor: ['#1F5BFF', '#3B82F6', '#60A5FA', '#93C5FD', '#BFDBFE'],
        hoverBackgroundColor: '#061A4A',
        borderRadius: 8,
        maxBarThickness: 22,
      },
    ],
  }

  const topOptions: ChartOptions<'bar'> = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 550, easing: 'easeOutQuart' },
    onClick: (_event, elements) => {
      if (elements.length === 0) return
      const service = topServices[elements[0].index]
      if (service) {
        navigate(
          `/admin/reservas?from=${range.from}&to=${range.to}&serviceId=${service.serviceId}`,
        )
      }
    },
    onHover: (event, elements) => {
      const target = event.native?.target as HTMLElement | null
      if (target) target.style.cursor = elements.length > 0 ? 'pointer' : 'default'
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#061A4A',
        titleColor: '#FFFFFF',
        bodyColor: '#DCE6FF',
        padding: 12,
        cornerRadius: 12,
        displayColors: false,
        callbacks: {
          label: (context) => {
            const service = topServices[context.dataIndex]
            return service
              ? `${service.total} citas · ${service.attended} atendidas · ${formatSoles(service.revenue)}`
              : `${context.parsed.x} citas`
          },
          afterBody: () => 'Clic para filtrar reservas por este servicio',
        },
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        grid: { color: gridColor },
        border: { display: false },
        ticks: { precision: 0, color: tickColor, font: { size: 11 } },
      },
      y: {
        grid: { display: false },
        border: { display: false },
        ticks: { color: axisLabelColor, font: { size: 11, weight: 700 } },
      },
    },
  }

  const cardMotion = (delay: number) => ({
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.35, delay, ease: 'easeOut' as const },
    whileHover: { y: -4 },
  })

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="v2-eyebrow text-electric">Panel de administración</span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] text-ink sm:text-4xl">
            Dashboard
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Resumen de reservas, ingresos y control rápido de la clínica.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/servicios" className="v2-btn v2-btn-outline-dark v2-btn-sm">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Gestionar servicios
          </Link>
          <button
            type="button"
            disabled={exportingPdf || loading}
            onClick={() => void handleExportPdf()}
            className="v2-btn v2-btn-blue v2-btn-sm"
          >
            {exportingPdf ? (
              <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Exportar PDF
          </button>
        </div>
      </header>

      {exportError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[1.4rem] border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-semibold text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {exportError}
        </div>
      )}

      {/* Selector de rango */}
      <div className="rounded-[1.8rem] border border-line bg-white p-5 shadow-[0_20px_45px_-35px_rgba(3,15,43,0.35)] sm:p-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <span className="v2-eyebrow text-electric">Rango de análisis</span>
            <p className="mt-1.5 text-lg font-extrabold tracking-[-0.02em] text-ink sm:text-xl">
              {rangeLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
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

            <span className="text-[11px] font-semibold text-muted" aria-live="polite">
              {loading
                ? 'Actualizando…'
                : lastUpdated
                  ? `Actualizado ${lastUpdated.toLocaleTimeString('es-PE', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hourCycle: 'h23',
                    })}`
                  : ''}
            </span>

            <button
              type="button"
              onClick={() => setReloadKey((value) => value + 1)}
              aria-label="Actualizar dashboard"
              title="Actualizar"
              className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-muted transition hover:rotate-90 hover:border-electric/40 hover:text-electric"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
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
              <button type="button" onClick={applyCustomRange} className="v2-btn v2-btn-blue v2-btn-sm">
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
          className="flex flex-wrap items-center justify-between gap-3 rounded-[1.4rem] border border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-700"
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
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="h-44 animate-pulse rounded-[1.8rem] bg-white/80" />
            <div className="h-44 animate-pulse rounded-[1.8rem] bg-white/80" />
            <div className="h-44 animate-pulse rounded-[1.8rem] bg-white/80" />
            <div className="h-44 animate-pulse rounded-[1.8rem] bg-white/80" />
          </div>
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="h-96 animate-pulse rounded-[1.8rem] bg-white/80 lg:col-span-7" />
            <div className="h-96 animate-pulse rounded-[1.8rem] bg-white/80 lg:col-span-5" />
          </div>
        </div>
      ) : data && summary ? (
        <div
          aria-busy={loading}
          className={`space-y-6 transition-opacity duration-300 ${loading ? 'opacity-60' : 'opacity-100'}`}
        >
          {/* KPIs principales */}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <motion.div
              {...cardMotion(0)}
              className="relative overflow-hidden rounded-[1.8rem] bg-[linear-gradient(135deg,#061A4A_0%,#0B2D7A_60%,#1F5BFF_140%)] p-6 text-white shadow-[0_24px_55px_-30px_rgba(3,15,43,0.75)]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-electric/40 blur-3xl"
              />
              <div className="relative">
                <div className="flex items-center justify-between gap-3">
                  <span className="v2-eyebrow text-electric-soft">Ingresos (S/)</span>
                  <motion.span
                    whileHover={{ rotate: -8, scale: 1.08 }}
                    className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-electric-soft"
                  >
                    <Wallet className="h-5 w-5" aria-hidden="true" />
                  </motion.span>
                </div>
                <p className="mt-5 text-3xl font-extrabold tracking-[-0.04em] 2xl:text-4xl">
                  {formatCurrency(summary.revenue)}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-white/65">
                  Suma de {summary.attended} {summary.attended === 1 ? 'cita atendida' : 'citas atendidas'}{' '}
                  en el rango. Las citas programadas y canceladas no suman.
                </p>
              </div>
            </motion.div>

            <motion.div
              {...cardMotion(0.04)}
              className="relative overflow-hidden rounded-[1.8rem] bg-[linear-gradient(135deg,#064E3B_0%,#047857_60%,#10B981_140%)] p-6 text-white shadow-[0_24px_55px_-30px_rgba(6,78,59,0.75)]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-emerald-300/30 blur-3xl"
              />
              <div className="relative">
                <div className="flex items-center justify-between gap-3">
                  <span className="v2-eyebrow text-emerald-100">Cobrado (S/)</span>
                  <motion.span
                    whileHover={{ rotate: -8, scale: 1.08 }}
                    className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-emerald-100"
                  >
                    <Coins className="h-5 w-5" aria-hidden="true" />
                  </motion.span>
                </div>
                <p className="mt-5 text-3xl font-extrabold tracking-[-0.04em] 2xl:text-4xl">
                  {formatCurrency(summary.collected)}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-white/70">
                  Pagos aprobados del rango menos lo reembolsado. Cada reserva cuenta una sola vez.
                </p>
              </div>
            </motion.div>

            <motion.div
              {...cardMotion(0.08)}
              className="flex flex-col rounded-[1.8rem] border border-line bg-white p-6 shadow-[0_20px_45px_-35px_rgba(3,15,43,0.35)]"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="v2-label mb-0">Citas totales</span>
                <span className="grid h-10 w-10 place-items-center rounded-full bg-electric/10 text-electric">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-4 text-4xl font-extrabold tracking-[-0.04em] text-ink">
                <CountUp value={summary.totalAppointments} />
              </p>
              <p className="mt-auto pt-3 text-xs font-semibold text-muted">
                {summary.totalAppointments === 0
                  ? 'Sin citas en el rango'
                  : `${summary.scheduled} programadas · ${summary.attended} atendidas`}
              </p>
            </motion.div>

            <motion.div
              {...cardMotion(0.12)}
              className="flex flex-col rounded-[1.8rem] border border-line bg-white p-6 shadow-[0_20px_45px_-35px_rgba(3,15,43,0.35)]"
            >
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
                  <motion.div
                    className="h-full rounded-full bg-red-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, summary.cancellationRate)}%` }}
                    transition={{ duration: 0.7, ease: 'easeOut' }}
                  />
                </div>
                <p className="text-xs font-semibold text-muted">
                  {summary.cancelled} de {summary.totalAppointments}{' '}
                  {summary.totalAppointments === 1 ? 'cita cancelada' : 'citas canceladas'}
                </p>
              </div>
            </motion.div>
          </div>

          {/* Estados */}
          <div className="grid gap-4 sm:grid-cols-3">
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
            ].map((item, index) => {
              const Icon = item.icon
              const share = summary.totalAppointments === 0 ? 0 : (item.value * 100) / summary.totalAppointments
              return (
                <motion.div
                  key={item.label}
                  {...cardMotion(0.16 + index * 0.05)}
                  className="rounded-[1.8rem] border border-line bg-white p-6 shadow-[0_20px_45px_-35px_rgba(3,15,43,0.35)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="v2-label mb-0">{item.label}</span>
                    <span className={`grid h-10 w-10 place-items-center rounded-full ${item.accent}`}>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <div className="mt-4 flex items-end justify-between gap-4">
                    <p className="text-4xl font-extrabold tracking-[-0.04em] text-ink">
                      <CountUp value={item.value} />
                    </p>
                    <span className="pb-1 text-xs font-extrabold text-muted">
                      {percentOf(item.value, summary.totalAppointments)}
                    </span>
                  </div>
                  <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-mist">
                    <motion.div
                      className={`h-full rounded-full ${item.bar}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, share)}%` }}
                      transition={{ duration: 0.7, delay: 0.1 + index * 0.05, ease: 'easeOut' }}
                    />
                  </div>
                </motion.div>
              )
            })}
          </div>

          {/* Gráficas con Chart.js */}
          <div className="grid gap-6 lg:grid-cols-12">
            <motion.section
              {...cardMotion(0.2)}
              className="flex min-w-0 flex-col rounded-[1.8rem] border border-line bg-white p-6 shadow-[0_20px_45px_-35px_rgba(3,15,43,0.35)] sm:p-7 lg:col-span-7"
              aria-labelledby="dashboard-daily-title"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 id="dashboard-daily-title" className="text-2xl font-extrabold tracking-[-0.03em] text-ink">
                    Reservas por día
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Citas registradas en cada día del rango. Haz clic en una barra para ver ese día.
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
                <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-[1.4rem] bg-mist px-6 py-12 text-center">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-electric shadow-sm">
                    <BarChart3 className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <p className="mt-4 font-extrabold text-ink">Sin citas en este rango</p>
                  <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">
                    Cuando haya reservas en las fechas elegidas verás aquí su distribución por día.
                  </p>
                </div>
              ) : (
                <div className="mt-6 h-72 w-full min-w-0">
                  <Bar
                    data={dailyData}
                    options={dailyOptions}
                    aria-label={`Gráfica de reservas por día: ${chartDays
                      .filter((day) => day.total > 0)
                      .map((day) => `${shortDayLabel(day.date, chartSameMonth)}: ${day.total}`)
                      .join(', ')}`}
                  />
                </div>
              )}
            </motion.section>

            <motion.section
              {...cardMotion(0.26)}
              className="flex min-w-0 flex-col rounded-[1.8rem] border border-line bg-white p-6 shadow-[0_20px_45px_-35px_rgba(3,15,43,0.35)] sm:p-7 lg:col-span-5"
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
                  Los más reservados en el rango. Pasa el cursor para ver detalle y haz clic para
                  filtrar reservas.
                </p>
              </div>

              {topServices.length === 0 ? (
                <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-[1.4rem] bg-mist px-6 py-10 text-center">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-electric shadow-sm">
                    <Award className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <p className="mt-4 font-extrabold text-ink">Aún no hay servicios reservados</p>
                  <p className="mt-1 max-w-xs text-sm text-muted">
                    El ranking aparecerá en cuanto existan citas en el rango.
                  </p>
                </div>
              ) : (
                <div className="mt-6 h-72 w-full min-w-0">
                  <Bar
                    data={topData}
                    options={topOptions}
                    aria-label={`Top de servicios por citas: ${topServices
                      .map((service) => `${service.serviceName}: ${service.total}`)
                      .join(', ')}`}
                  />
                </div>
              )}
            </motion.section>
          </div>

          {/* Calendario FullCalendar y próximas 24 horas */}
          <div className="grid gap-6 lg:grid-cols-12">
            <motion.section
              {...cardMotion(0.3)}
              className="min-w-0 rounded-[1.8rem] border border-line bg-white p-6 shadow-[0_20px_45px_-35px_rgba(3,15,43,0.35)] sm:p-7 lg:col-span-7"
              aria-labelledby="dashboard-calendar-title"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 id="dashboard-calendar-title" className="text-2xl font-extrabold tracking-[-0.03em] text-ink">
                    Calendario
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Citas del mes por estado. Haz clic en una cita para ver el detalle o en un día
                    para abrir sus reservas.
                  </p>
                </div>
              </div>

              <div ref={calendarContainerRef} className="admin-calendar mt-5 min-w-0">
                <FullCalendar
                  ref={calendarRef}
                  plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                  locale={esLocale}
                  initialView="dayGridMonth"
                  initialDate={`${data.calendarMonth}-01T12:00:00`}
                  firstDay={1}
                  height="auto"
                  headerToolbar={{
                    left: 'prev,next today',
                    center: 'title',
                    right: 'dayGridMonth,timeGridWeek,timeGridDay',
                  }}
                  buttonText={{ today: 'Hoy', month: 'Mes', week: 'Semana', day: 'Día' }}
                  dayMaxEvents={3}
                  eventDisplay="block"
                  displayEventTime
                  eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
                  events={calendarEvents}
                  datesSet={handleDatesSet}
                  eventClick={handleEventClick}
                  eventDidMount={(info) => {
                    const event = info.event.extendedProps.event as DashboardCalendarEvent | undefined
                    if (event) {
                      info.el.setAttribute(
                        'title',
                        `${limaTimeRange(event.startUtc, event.endUtc)} · ${event.serviceName} — ${event.clientName} (${event.status})`,
                      )
                    }
                  }}
                  dateClick={(arg) => navigate(`/admin/reservas?from=${arg.dateStr}&to=${arg.dateStr}`)}
                />
              </div>

              <div className="mt-4 flex flex-wrap gap-4 border-t border-line pt-4 text-[11px] font-bold text-muted">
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
            </motion.section>

            <motion.section
              {...cardMotion(0.36)}
              className="flex min-w-0 flex-col rounded-[1.8rem] border border-line bg-white p-6 shadow-[0_20px_45px_-35px_rgba(3,15,43,0.35)] sm:p-7 lg:col-span-5"
              aria-labelledby="dashboard-upcoming-title"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 id="dashboard-upcoming-title" className="text-2xl font-extrabold tracking-[-0.03em] text-ink">
                    Próximas 24 horas
                  </h2>
                  <p className="mt-1 text-sm text-muted">Citas programadas que empezarán pronto.</p>
                </div>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-electric/10 text-electric">
                  <Clock3 className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              {data.upcomingNext24Hours.length === 0 ? (
                <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-[1.4rem] bg-mist px-6 py-12 text-center">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-electric shadow-sm">
                    <Clock3 className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <p className="mt-4 font-extrabold text-ink">No hay citas en las próximas 24 horas</p>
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
                      <motion.li
                        key={appointment.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.25 }}
                        className="rounded-[1.3rem] border border-line bg-mist/60 p-4 transition hover:border-electric/30"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-extrabold text-ink">{appointment.clientName}</p>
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
                            className="admin-action-whatsapp mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-100"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Avisar por WhatsApp
                          </a>
                        )}
                      </motion.li>
                    )
                  })}
                </ul>
              )}
            </motion.section>
          </div>
        </div>
      ) : null}

      {selectedEvent && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-deep/70 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedEvent(null)
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="calendar-event-title"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="w-full max-w-lg rounded-[2rem] border border-line bg-white p-6 shadow-[0_40px_90px_-30px_rgba(3,15,43,0.8)] sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="v2-eyebrow text-electric">Detalle de la cita</span>
                <h2
                  id="calendar-event-title"
                  className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-ink"
                >
                  {selectedEvent.serviceName}
                </h2>
                <p className="mt-1 text-sm text-muted">Cita #{selectedEvent.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Cerrar detalle de la cita"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-muted transition hover:border-ink/20 hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <dl className="mt-5 space-y-3 border-t border-line pt-5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Cliente</dt>
                <dd className="text-right font-bold text-ink">{selectedEvent.clientName}</dd>
              </div>
              {selectedEvent.clientPhone && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Teléfono</dt>
                  <dd className="text-right font-semibold text-ink">{selectedEvent.clientPhone}</dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Fecha y hora</dt>
                <dd className="text-right font-semibold text-ink">
                  {formatDateInputLong(limaDateInputFromUtc(selectedEvent.startUtc))}
                  <br />
                  {limaTimeRange(selectedEvent.startUtc, selectedEvent.endUtc)} (Lima)
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Estado</dt>
                <dd>
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.06em] ${
                      selectedEvent.status === 'Atendida'
                        ? 'bg-emerald-50 text-emerald-700'
                        : selectedEvent.status === 'Cancelada'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-electric/10 text-electric'
                    }`}
                  >
                    {selectedEvent.status}
                  </span>
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Precio</dt>
                <dd className="text-right font-extrabold text-ink">
                  {formatSoles(selectedEvent.servicePrice)}
                </dd>
              </div>
              {selectedEvent.notes && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Notas</dt>
                  <dd className="text-right text-muted">{selectedEvent.notes}</dd>
                </div>
              )}
            </dl>

            <div className="mt-6 flex flex-col gap-2.5 border-t border-line pt-5 sm:flex-row sm:flex-wrap">
              <Link
                to={`/admin/reservas?from=${limaDateInputFromUtc(selectedEvent.startUtc)}&to=${limaDateInputFromUtc(selectedEvent.startUtc)}`}
                className="v2-btn v2-btn-blue v2-btn-sm"
              >
                Ver reservas del día
              </Link>
              {selectedEvent.clientPhone && (
                <a
                  href={whatsAppUrlForPhone(
                    selectedEvent.clientPhone,
                    `Hola ${selectedEvent.clientName}, te recordamos tu cita de ${selectedEvent.serviceName} en FisioMarca el ${formatDateInputLong(limaDateInputFromUtc(selectedEvent.startUtc))} de ${limaTime(selectedEvent.startUtc)} a ${limaTime(selectedEvent.endUtc)}. ¡Te esperamos!`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="admin-action-whatsapp v2-btn v2-btn-outline-dark v2-btn-sm"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Avisar por WhatsApp
                </a>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}
