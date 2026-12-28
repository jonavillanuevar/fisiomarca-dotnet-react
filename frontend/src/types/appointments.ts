export type AppointmentStatus = 'PendientePago' | 'Programada' | 'Atendida' | 'Cancelada'

export type PaymentStatus =
  | 'Pendiente'
  | 'Aprobado'
  | 'Rechazado'
  | 'Expirado'
  | 'Cancelado'
  | 'ReembolsoParcial'
  | 'Reembolsado'

/** Cita del cliente (coincide con AppointmentDto de la API). */
export interface Appointment {
  id: number
  serviceId: number
  serviceName: string
  servicePrice: number
  startUtc: string
  endUtc: string
  status: AppointmentStatus
  notes: string | null
  createdAtUtc: string
  canCancel: boolean
  canReschedule: boolean
  paymentReference: string | null
  paymentStatus: PaymentStatus | null
  checkoutUrl: string | null
  paymentExpiresAtUtc: string | null
  refundedAmount: number | null
}

export type SlotState = 'available' | 'occupied' | 'past' | 'outside'

export interface AvailabilitySlot {
  startTime: string
  endTime: string
  state: SlotState
  available: boolean
}

export interface Availability {
  date: string
  isOpen: boolean
  closedReason: 'past_date' | 'weekend' | 'holiday' | null
  closedMessage: string | null
  serviceCount: number
  totalDurationMinutes: number
  slots: AvailabilitySlot[]
}

/** Datos para redirigir al cliente al checkout del proveedor tras crear la reserva. */
export interface PaymentCheckout {
  paymentOrderId: number
  reference: string
  status: PaymentStatus
  amount: number
  expiresAtUtc: string
  checkoutUrl: string
  provider: string
}

export interface BookingResult {
  appointments: Appointment[]
  totalPrice: number
  totalDurationMinutes: number
  startUtc: string
  endUtc: string
  payment: PaymentCheckout | null
}

export interface PaymentRefund {
  appointmentId: number | null
  amount: number
  reason: string
  providerRefundId: string | null
  createdAtUtc: string
}

export interface PaymentAppointment {
  id: number
  serviceName: string
  servicePrice: number
  startUtc: string
  endUtc: string
  status: AppointmentStatus
}

export interface PaymentStatusDetail {
  paymentOrderId: number
  reference: string
  status: PaymentStatus
  provider: string
  amount: number
  refundedAmount: number
  netPaidAmount: number
  paidAtUtc: string | null
  expiresAtUtc: string
  checkoutUrl: string | null
  statusDetail: string | null
  canSimulate: boolean
  refunds: PaymentRefund[]
  appointments: PaymentAppointment[]
}

export type SimulationOutcome = 'approved' | 'rejected' | 'pending'

export interface CreateAppointmentPayload {
  serviceIds: number[]
  date: string
  startTime: string
  notes?: string | null
}

export interface RescheduleAppointmentPayload {
  date: string
  startTime: string
  serviceId?: number | null
}
