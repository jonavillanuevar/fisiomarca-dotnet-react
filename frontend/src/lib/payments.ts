import type { PaymentStatus } from '../types/appointments'

/** Textos visibles para el estado de una orden de pago. */
export const paymentStatusLabels: Record<PaymentStatus, string> = {
  Pendiente: 'Pago pendiente',
  Aprobado: 'Pagado',
  Rechazado: 'Pago rechazado',
  Expirado: 'Pago vencido',
  Cancelado: 'Cancelado',
  ReembolsoParcial: 'Reembolso parcial',
  Reembolsado: 'Reembolsado',
}

/** Clases Tailwind de la etiqueta de estado de pago. */
export const paymentStatusStyles: Record<PaymentStatus, string> = {
  Pendiente: 'bg-amber-50 text-amber-700',
  Aprobado: 'bg-emerald-50 text-emerald-700',
  Rechazado: 'bg-red-50 text-red-700',
  Expirado: 'bg-slate-100 text-slate-600',
  Cancelado: 'bg-slate-100 text-slate-600',
  ReembolsoParcial: 'bg-sky-50 text-sky-700',
  Reembolsado: 'bg-sky-50 text-sky-700',
}

/** Estados de pago en los que la orden tiene dinero cobrado (total o parcialmente). */
export function isPaidStatus(status: PaymentStatus | null | undefined): boolean {
  return status === 'Aprobado' || status === 'ReembolsoParcial'
}

export function refundReasonLabel(reason: string): string {
  switch (reason) {
    case 'CancelacionCliente':
      return 'Cancelación del cliente'
    case 'CancelacionAdmin':
      return 'Cancelación por la clínica'
    case 'PagoTardio':
      return 'Pago tardío'
    default:
      return reason
  }
}
