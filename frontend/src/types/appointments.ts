export type AppointmentStatus = 'Programada' | 'Atendida' | 'Cancelada'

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

export interface BookingResult {
  appointments: Appointment[]
  totalPrice: number
  totalDurationMinutes: number
  startUtc: string
  endUtc: string
}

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
