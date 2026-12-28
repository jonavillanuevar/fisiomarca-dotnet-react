import {
  AlertCircle,
  CalendarDays,
  CalendarX2,
  CheckCircle2,
  Clock3,
  Coins,
  FileSpreadsheet,
  FileText,
  LoaderCircle,
  Wallet,
  XCircle,
} from 'lucide-react'
import { motion } from 'motion/react'
import { useCallback, useEffect, useState } from 'react'
import { FormAlert } from '../components/auth/FormAlert'
import { useAuth } from '../context/auth-context'
import { formatRangeLabel, monthRangeLima } from '../lib/adminDates'
import { downloadAdminAppointmentsReport, getDashboard } from '../lib/adminApi'
import { ApiError } from '../lib/authApi'
import { formatSoles } from '../lib/format'
import type { DashboardData } from '../types/admin'

function formatCurrency(amount: number): string {
  return `S/ ${new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 }).format(amount)}`
}

export function AdminReportsPage() {
  const { withAuth } = useAuth()
  const initial = monthRangeLima()
  const [from, setFrom] = useState(initial.from)
  const [to, setTo] = useState(initial.to)
  const [appliedFrom, setAppliedFrom] = useState(initial.from)
  const [appliedTo, setAppliedTo] = useState(initial.to)
  const [rangeError, setRangeError] = useState<string | null>(null)
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [exporting, setExporting] = useState<'pdf' | 'xlsx' | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const loadPreview = useCallback(async () => {
    try {
      const result = await withAuth((token) =>
        getDashboard(token, {
          from: appliedFrom,
          to: appliedTo,
          month: appliedFrom.slice(0, 7),
        }),
      )
      setData(result)
      setError(null)
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : 'No se pudo cargar la vista previa del reporte.',
      )
    } finally {
      setLoading(false)
    }
  }, [appliedFrom, appliedTo, withAuth])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    void loadPreview()
  }, [loadPreview])

  function applyRange() {
    if (!from || !to) {
      setRangeError('Elige una fecha "desde" y una fecha "hasta".')
      return
    }
    if (from > to) {
      setRangeError('La fecha "desde" no puede ser posterior a la fecha "hasta".')
      return
    }
    setRangeError(null)
    setSuccess(null)
    if (from === appliedFrom && to === appliedTo) {
      void loadPreview()
      return
    }
    setLoading(true)
    setAppliedFrom(from)
    setAppliedTo(to)
  }

  async function handleExport(format: 'pdf' | 'xlsx') {
    setExporting(format)
    setError(null)
    setSuccess(null)
    try {
      await withAuth((token) =>
        downloadAdminAppointmentsReport(token, format, { from: appliedFrom, to: appliedTo }),
      )
      setSuccess(`Reporte ${format === 'pdf' ? 'PDF' : 'Excel'} descargado correctamente.`)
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

  const summary = data?.summary

  return (
    <div className="space-y-6">
      <header>
        <span className="v2-eyebrow text-electric">Gestión</span>
        <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] text-ink sm:text-4xl">
          Reportes
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Genera reportes de reservas en PDF y Excel con el resumen del rango y el detalle de
          citas. Los archivos respetan el rango seleccionado.
        </p>
      </header>

      <div className="rounded-[1.8rem] border border-line bg-white p-5 shadow-[0_20px_45px_-35px_rgba(3,15,43,0.35)] sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div>
              <label htmlFor="report-from" className="v2-label">
                Desde
              </label>
              <input
                id="report-from"
                type="date"
                value={from}
                max={to || undefined}
                onChange={(event) => {
                  setFrom(event.target.value)
                  setRangeError(null)
                }}
                className="v2-input sm:w-44"
              />
            </div>
            <div>
              <label htmlFor="report-to" className="v2-label">
                Hasta
              </label>
              <input
                id="report-to"
                type="date"
                value={to}
                min={from || undefined}
                onChange={(event) => {
                  setTo(event.target.value)
                  setRangeError(null)
                }}
                className="v2-input sm:w-44"
              />
            </div>
            <button type="button" onClick={applyRange} className="v2-btn v2-btn-outline-dark v2-btn-sm">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              Aplicar rango
            </button>
          </div>
          <p className="text-sm font-extrabold text-ink">
            {formatRangeLabel({ from: appliedFrom, to: appliedTo })}
          </p>
        </div>
        {rangeError && (
          <p role="alert" className="mt-3 flex items-center gap-2 text-sm font-semibold text-red-600">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {rangeError}
          </p>
        )}
      </div>

      {success && <FormAlert tone="success">{success}</FormAlert>}
      {error && <FormAlert tone="error">{error}</FormAlert>}

      {/* Tarjetas de exportación */}
      <div className="grid gap-5 lg:grid-cols-2">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32 }}
          whileHover={{ y: -4 }}
          className="flex flex-col rounded-[1.8rem] border border-line bg-white p-6 shadow-[0_20px_45px_-35px_rgba(3,15,43,0.35)] sm:p-7"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-[1.1rem] bg-red-50 text-red-500">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="v2-chip bg-mist text-muted">Resumen + detalle</span>
          </div>
          <h2 className="mt-5 text-2xl font-extrabold tracking-[-0.03em] text-ink">Reporte PDF</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Documento listo para imprimir con la cabecera FisioMarca, resumen del rango (ingresos,
            citas y tasa de cancelación) y la tabla de citas con cliente, servicio, estado y precio.
          </p>
          <button
            type="button"
            disabled={exporting !== null || loading}
            onClick={() => void handleExport('pdf')}
            className="v2-btn v2-btn-blue mt-6 w-full"
          >
            {exporting === 'pdf' ? (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <FileText className="h-4 w-4" aria-hidden="true" />
            )}
            Descargar PDF
          </button>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.06 }}
          whileHover={{ y: -4 }}
          className="flex flex-col rounded-[1.8rem] border border-line bg-white p-6 shadow-[0_20px_45px_-35px_rgba(3,15,43,0.35)] sm:p-7"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-[1.1rem] bg-emerald-50 text-emerald-600">
              <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="v2-chip bg-mist text-muted">Excel .xlsx</span>
          </div>
          <h2 className="mt-5 text-2xl font-extrabold tracking-[-0.03em] text-ink">Reporte Excel</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Hoja de cálculo editable con el mismo resumen y la misma lista de citas, filtros
            aplicados y columnas de cliente, contacto, servicio, estado, precio y notas.
          </p>
          <button
            type="button"
            disabled={exporting !== null || loading}
            onClick={() => void handleExport('xlsx')}
            className="v2-btn v2-btn-outline-dark mt-6 w-full"
          >
            {exporting === 'xlsx' ? (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            )}
            Descargar Excel
          </button>
        </motion.section>
      </div>

      {/* Vista previa */}
      {loading && !data ? (
        <div className="flex items-center justify-center gap-2.5 rounded-[1.8rem] border border-line bg-white px-6 py-16 text-sm font-semibold text-muted">
          <LoaderCircle className="h-5 w-5 animate-spin text-electric" aria-hidden="true" />
          Cargando vista previa…
        </div>
      ) : data && summary ? (
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.1 }}
          className="rounded-[1.8rem] border border-line bg-white p-6 shadow-[0_20px_45px_-35px_rgba(3,15,43,0.35)] sm:p-7"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="v2-eyebrow text-electric">Vista previa</span>
              <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-ink">
                Resumen del rango
              </h2>
            </div>
            {loading && (
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-muted">
                <LoaderCircle className="h-3.5 w-3.5 animate-spin text-electric" aria-hidden="true" />
                Actualizando…
              </span>
            )}
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[1.5rem] bg-[linear-gradient(135deg,#061A4A_0%,#1F5BFF_140%)] p-5 text-white">
              <div className="flex items-center justify-between gap-2">
                <span className="v2-eyebrow text-electric-soft">Ingresos (S/)</span>
                <Wallet className="h-4 w-4 text-electric-soft" aria-hidden="true" />
              </div>
              <p className="mt-3 text-3xl font-extrabold tracking-[-0.04em]">
                {formatCurrency(summary.revenue)}
              </p>
              <p className="mt-1 text-xs text-white/65">Solo citas atendidas del rango.</p>
            </div>
            <div className="rounded-[1.5rem] bg-[linear-gradient(135deg,#064E3B_0%,#10B981_140%)] p-5 text-white">
              <div className="flex items-center justify-between gap-2">
                <span className="v2-eyebrow text-emerald-100">Cobrado (S/)</span>
                <Coins className="h-4 w-4 text-emerald-100" aria-hidden="true" />
              </div>
              <p className="mt-3 text-3xl font-extrabold tracking-[-0.04em]">
                {formatCurrency(summary.collected)}
              </p>
              <p className="mt-1 text-xs text-white/70">Pagos aprobados menos reembolsos.</p>
            </div>
            {[
              { label: 'Citas totales', value: summary.totalAppointments, icon: CalendarDays, tone: 'text-electric bg-electric/10' },
              { label: 'Atendidas', value: summary.attended, icon: CheckCircle2, tone: 'text-emerald-600 bg-emerald-50' },
              { label: 'Programadas', value: summary.scheduled, icon: Clock3, tone: 'text-electric bg-electric/10' },
              { label: 'Canceladas', value: summary.cancelled, icon: XCircle, tone: 'text-red-500 bg-red-50' },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div key={item.label} className="rounded-[1.5rem] border border-line bg-mist/50 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
                      {item.label}
                    </span>
                    <span className={`grid h-8 w-8 place-items-center rounded-full ${item.tone}`}>
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-ink">{item.value}</p>
                </div>
              )
            })}
            <div className="rounded-[1.5rem] border border-line bg-mist/50 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
                  Tasa cancelación
                </span>
                <CalendarX2 className="h-3.5 w-3.5 text-red-500" aria-hidden="true" />
              </div>
              <p className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-ink">
                {Math.round(summary.cancellationRate * 10) / 10}%
              </p>
            </div>
          </div>

          {data.topServices.length > 0 && (
            <div className="mt-6 border-t border-line pt-5">
              <p className="v2-label">Top servicios del rango</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {data.topServices.map((service) => (
                  <span key={service.serviceId} className="v2-chip bg-mist text-muted">
                    {service.serviceName} · {service.total} {service.total === 1 ? 'cita' : 'citas'} ·{' '}
                    {formatSoles(service.revenue)}
                  </span>
                ))}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-muted">
                El PDF y el Excel incluyen el detalle completo de las citas del rango. Para filtrar
                por estado, cliente o servicio antes de exportar, usa la sección{' '}
                <strong className="font-bold text-ink">Reservas</strong>.
              </p>
            </div>
          )}
        </motion.section>
      ) : null}
    </div>
  )
}
