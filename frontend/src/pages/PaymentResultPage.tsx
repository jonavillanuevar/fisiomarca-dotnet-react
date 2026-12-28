import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  LoaderCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/auth-context'
import { formatDateInputLong, limaDateInputFromUtc, limaDateTime, limaTimeRange } from '../lib/appointments'
import { getPaymentStatus, simulatePayment } from '../lib/appointmentsApi'
import { ApiError } from '../lib/authApi'
import { formatSoles } from '../lib/format'
import { paymentStatusLabels, paymentStatusStyles, refundReasonLabel } from '../lib/payments'
import type { PaymentStatus, PaymentStatusDetail, SimulationOutcome } from '../types/appointments'

interface StatusPresentation {
  title: string
  description: string
  tone: 'pending' | 'success' | 'danger' | 'neutral' | 'info'
  icon: typeof Clock3
}

const presentations: Record<PaymentStatus, StatusPresentation> = {
  Pendiente: {
    title: 'Pago pendiente',
    description:
      'Estamos esperando la confirmación del pago. Tu franja sigue reservada hasta el vencimiento indicado; si ya pagaste, esta pantalla se actualizará automáticamente.',
    tone: 'pending',
    icon: Clock3,
  },
  Aprobado: {
    title: '¡Pago aprobado!',
    description:
      'Tu reserva quedó confirmada. Te esperamos en FisioMarca, Los Olivos. Puedes revisar, reprogramar o cancelar tus citas desde “Mis reservas”.',
    tone: 'success',
    icon: CheckCircle2,
  },
  Rechazado: {
    title: 'Pago rechazado',
    description:
      'No se realizó ningún cobro y la franja quedó libre. Puedes reservar de nuevo e intentar con otro medio de pago.',
    tone: 'danger',
    icon: XCircle,
  },
  Expirado: {
    title: 'Reserva vencida',
    description:
      'Pasaron los 15 minutos de retención sin un pago aprobado y la franja se liberó. Si el pago llegó a cobrarse, se reembolsará automáticamente en su totalidad.',
    tone: 'neutral',
    icon: Clock3,
  },
  Cancelado: {
    title: 'Pago cancelado',
    description: 'La reserva se canceló antes de completar el pago. No hubo ningún cobro.',
    tone: 'neutral',
    icon: XCircle,
  },
  ReembolsoParcial: {
    title: 'Pago con reembolso parcial',
    description:
      'Se devolvió automáticamente el importe de la cita cancelada a tu medio de pago original. El resto de tu reserva sigue confirmado.',
    tone: 'info',
    icon: RotateCcw,
  },
  Reembolsado: {
    title: 'Pago reembolsado',
    description:
      'El importe cobrado fue devuelto a tu medio de pago original. Puede tardar unos días en reflejarse según tu banco.',
    tone: 'info',
    icon: RotateCcw,
  },
}

const toneStyles: Record<StatusPresentation['tone'], string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  info: 'bg-sky-50 text-sky-700 border-sky-200',
}

const simulationCopy: Record<SimulationOutcome, { label: string; className: string }> = {
  approved: {
    label: 'Simular pago aprobado',
    className: 'rounded-full bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60',
  },
  rejected: {
    label: 'Simular pago rechazado',
    className: 'rounded-full bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-60',
  },
  pending: {
    label: 'Dejar pendiente (revisión manual)',
    className: 'rounded-full border border-line bg-white px-4 py-2.5 text-sm font-bold text-muted transition hover:border-ink/20 hover:text-ink disabled:opacity-60',
  },
}

function isInternalUrl(url: string): boolean {
  if (url.startsWith('/')) return true
  try {
    return new URL(url).origin === window.location.origin
  } catch {
    return false
  }
}

export function PaymentResultPage() {
  const { reference = '' } = useParams<{ reference: string }>()
  const { withAuth } = useAuth()

  const [payment, setPayment] = useState<PaymentStatusDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [simulating, setSimulating] = useState<SimulationOutcome | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const status = payment?.status ?? null

  useEffect(() => {
    let active = true
    const hadData = payment !== null

    const load = () => {
      withAuth((token) => getPaymentStatus(token, reference))
        .then((result) => {
          if (!active) return
          setPayment(result)
          setError(null)
          setLoading(false)
        })
        .catch((requestError: unknown) => {
          if (!active) return
          if (!hadData) {
            setError(
              requestError instanceof ApiError
                ? requestError.message
                : 'No se pudo consultar el estado del pago. Inténtalo de nuevo.',
            )
            setLoading(false)
          }
        })
    }

    void load()
    // Mientras la orden siga pendiente se consulta el estado cada 4 segundos.
    const interval = status === 'Pendiente' ? window.setInterval(load, 4000) : undefined

    return () => {
      active = false
      if (interval !== undefined) window.clearInterval(interval)
    }
    // El efecto solo debe reiniciarse al cambiar de orden, de estado o de reintento manual.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [reference, withAuth, status, reloadKey])

  async function handleSimulate(outcome: SimulationOutcome) {
    setSimulating(outcome)
    setActionError(null)
    try {
      const updated = await withAuth((token) => simulatePayment(token, reference, outcome))
      setPayment(updated)
    } catch (requestError) {
      setActionError(
        requestError instanceof ApiError
          ? requestError.message
          : 'No se pudo simular el pago. Inténtalo de nuevo.',
      )
    } finally {
      setSimulating(null)
    }
  }

  const presentation = status ? presentations[status] : null
  const StatusIcon = presentation?.icon ?? Clock3
  const checkoutUrl = payment?.checkoutUrl ?? null
  const canRedirectToCheckout =
    status === 'Pendiente' &&
    checkoutUrl !== null &&
    checkoutUrl.length > 0 &&
    !isInternalUrl(checkoutUrl) &&
    payment?.provider !== 'Fake'

  return (
    <div className="bg-mist">
      <section className="relative overflow-hidden bg-navy pb-16 pt-36 text-white lg:pt-44">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full bg-electric/30 blur-3xl"
        />
        <div className="v2-container relative">
          <span className="v2-chip border border-white/20 bg-white/10 text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-electric-soft" aria-hidden="true" />
            Pago en línea
          </span>
          <h1 className="mt-5 max-w-3xl text-4xl font-extrabold tracking-[-0.045em] sm:text-5xl lg:text-6xl">
            Resultado de tu pago.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70">
            Aquí puedes revisar el estado de tu orden, las citas asociadas y cualquier devolución
            automática.
          </p>
        </div>
      </section>

      <section className="relative z-10 pb-24 pt-10">
        <div className="v2-container">
          {loading ? (
            <div className="flex items-center justify-center gap-2.5 rounded-[2rem] border border-line bg-white px-6 py-16 text-sm font-semibold text-muted">
              <LoaderCircle className="h-5 w-5 animate-spin text-electric" aria-hidden="true" />
              Consultando el estado del pago…
            </div>
          ) : error || !payment || !presentation ? (
            <div className="mx-auto flex max-w-xl flex-col items-center rounded-[2.2rem] border border-line bg-white px-6 py-14 text-center shadow-[0_30px_70px_-40px_rgba(3,15,43,0.45)] sm:px-10">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-red-50 text-red-600">
                <AlertCircle className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-2xl font-extrabold tracking-[-0.03em] text-ink">
                No pudimos mostrar el pago
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
                {error ?? 'La orden de pago no existe o no tienes acceso a ella.'}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setReloadKey((value) => value + 1)}
                  className="v2-btn v2-btn-blue v2-btn-sm"
                >
                  Reintentar
                </button>
                <Link to="/mis-reservas" className="v2-btn v2-btn-outline-dark v2-btn-sm">
                  Ir a mis reservas
                </Link>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-4xl space-y-5">
              <div className="overflow-hidden rounded-[2.2rem] border border-line bg-white shadow-[0_30px_70px_-40px_rgba(3,15,43,0.45)]">
                <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-start sm:justify-between sm:p-8">
                  <div className="flex items-start gap-4">
                    <span
                      className={`grid h-14 w-14 shrink-0 place-items-center rounded-full border ${toneStyles[presentation.tone]}`}
                    >
                      <StatusIcon className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="v2-label">Estado del pago</span>
                      <h2 className="mt-1 text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
                        {presentation.title}
                      </h2>
                      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                        {presentation.description}
                      </p>
                      {status === 'Pendiente' && payment.statusDetail === 'pending_review_manual' && (
                        <p className="mt-2 text-sm font-semibold text-amber-700">
                          El proveedor marcó el pago en revisión manual; te avisaremos cuando se
                          confirme.
                        </p>
                      )}
                    </div>
                  </div>
                  <span
                    className={`inline-flex shrink-0 self-start rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.06em] ${paymentStatusStyles[payment.status]}`}
                  >
                    {paymentStatusLabels[payment.status]}
                  </span>
                </div>

                <div className="border-t border-line px-6 py-6 sm:px-8">
                  <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <dt className="v2-label">Referencia</dt>
                      <dd className="break-all font-bold text-ink">{payment.reference}</dd>
                    </div>
                    <div>
                      <dt className="v2-label">Importe total</dt>
                      <dd className="font-extrabold text-ink">{formatSoles(payment.amount)}</dd>
                    </div>
                    <div>
                      <dt className="v2-label">Reembolsado</dt>
                      <dd className="font-extrabold text-ink">{formatSoles(payment.refundedAmount)}</dd>
                    </div>
                    <div>
                      <dt className="v2-label">Neto cobrado</dt>
                      <dd className="font-extrabold text-ink">{formatSoles(payment.netPaidAmount)}</dd>
                    </div>
                  </dl>

                  <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-muted">
                    <CalendarDays className="h-3.5 w-3.5 text-electric" aria-hidden="true" />
                    {status === 'Pendiente'
                      ? `Retención vigente hasta ${limaDateTime(payment.expiresAtUtc)}`
                      : `Vencimiento de la retención: ${limaDateTime(payment.expiresAtUtc)}`}
                    {payment.paidAtUtc && (
                      <span>· Pagado el {limaDateTime(payment.paidAtUtc)}</span>
                    )}
                    {payment.statusDetail && (
                      <span className="rounded-full bg-mist px-2.5 py-0.5">{payment.statusDetail}</span>
                    )}
                  </p>

                  {canRedirectToCheckout && (
                    <a href={checkoutUrl} className="v2-btn v2-btn-blue mt-5">
                      <CreditCard className="h-4 w-4" aria-hidden="true" />
                      Pagar ahora con Mercado Pago
                    </a>
                  )}
                </div>
              </div>

              {payment.canSimulate && status === 'Pendiente' && (
                <div className="rounded-[1.8rem] border border-amber-200 bg-amber-50/70 p-5 sm:p-6">
                  <span className="v2-eyebrow text-amber-700">Proveedor de pruebas (Fake)</span>
                  <p className="mt-2 text-sm leading-relaxed text-amber-900">
                    Este entorno no cobra dinero real. Simula la respuesta del checkout para
                    comprobar el flujo completo.
                  </p>
                  {actionError && (
                    <p role="alert" className="mt-3 flex items-start gap-2 text-sm font-semibold text-red-700">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      {actionError}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    {(Object.keys(simulationCopy) as SimulationOutcome[]).map((outcome) => (
                      <button
                        key={outcome}
                        type="button"
                        disabled={simulating !== null}
                        onClick={() => void handleSimulate(outcome)}
                        className={simulationCopy[outcome].className}
                      >
                        {simulating === outcome ? 'Simulando…' : simulationCopy[outcome].label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-[1.8rem] border border-line bg-white p-6 shadow-[0_24px_55px_-42px_rgba(3,15,43,0.45)] sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-xl font-extrabold tracking-[-0.03em] text-ink">
                    Citas de esta reserva
                  </h2>
                  <span className="rounded-full bg-electric/10 px-3 py-1 text-xs font-extrabold text-electric">
                    {payment.appointments.length}
                  </span>
                </div>
                <ul className="mt-4 space-y-3">
                  {payment.appointments.map((appointment) => (
                    <li
                      key={appointment.id}
                      className="flex flex-col justify-between gap-2 rounded-[1.4rem] bg-mist px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4"
                    >
                      <div>
                        <p className="font-extrabold text-ink">{appointment.serviceName}</p>
                        <p className="mt-0.5 text-xs font-semibold text-muted">
                          {formatDateInputLong(limaDateInputFromUtc(appointment.startUtc))} ·{' '}
                          {limaTimeRange(appointment.startUtc, appointment.endUtc)} · Cita #
                          {appointment.id}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            appointment.status === 'Programada'
                              ? 'bg-electric/10 text-electric'
                              : appointment.status === 'Atendida'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-600'
                          }`}
                        >
                          {appointment.status}
                        </span>
                        <span className="font-extrabold text-ink">
                          {formatSoles(appointment.servicePrice)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>

                {payment.refunds.length > 0 && (
                  <div className="mt-5 border-t border-line pt-5">
                    <h5 className="v2-label">Reembolsos</h5>
                    <ul className="mt-3 space-y-2">
                      {payment.refunds.map((refund, index) => (
                        <li
                          key={`${refund.createdAtUtc}-${index}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-[1.2rem] bg-sky-50/70 px-4 py-3 text-sm"
                        >
                          <span className="font-semibold text-ink">
                            {refundReasonLabel(refund.reason)}
                            {refund.appointmentId ? ` · Cita #${refund.appointmentId}` : ''}
                          </span>
                          <span className="font-extrabold text-sky-700">
                            {formatSoles(refund.amount)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Link to="/mis-reservas" className="v2-btn v2-btn-blue">
                  {status === 'Aprobado' || status === 'ReembolsoParcial'
                    ? 'Ver mis reservas'
                    : 'Ir a mis reservas'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to="/servicios" className="v2-btn v2-btn-outline-dark">
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  {status === 'Rechazado' || status === 'Expirado' || status === 'Cancelado'
                    ? 'Reservar otra cita'
                    : 'Ver servicios'}
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
