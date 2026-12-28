import type {
  Appointment,
  Availability,
  BookingResult,
  CreateAppointmentPayload,
  PaymentStatusDetail,
  RescheduleAppointmentPayload,
  SimulationOutcome,
} from '../types/appointments'
import { request } from './authApi'

/** Consulta las franjas de una fecha para uno o varios servicios. */
export function getAvailability(
  date: string,
  serviceIds: number[],
  excludeAppointmentId?: number,
  signal?: AbortSignal,
): Promise<Availability> {
  const params = new URLSearchParams({ date, serviceIds: serviceIds.join(',') })

  if (excludeAppointmentId) {
    params.set('excludeAppointmentId', String(excludeAppointmentId))
  }

  return fetch(`/api/appointments/availability?${params.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  }).then(async (response) => {
    if (!response.ok) {
      let message = 'No se pudo consultar la disponibilidad.'
      try {
        const data = (await response.json()) as { message?: string }
        if (data.message) message = data.message
      } catch {
        // Respuesta sin JSON: se conserva el mensaje genérico.
      }
      throw new Error(message)
    }

    return (await response.json()) as Availability
  })
}

export function createAppointment(
  accessToken: string,
  payload: CreateAppointmentPayload,
): Promise<BookingResult> {
  return request<BookingResult>('/api/appointments', {
    method: 'POST',
    body: payload,
    accessToken,
  })
}

export function getMyAppointments(accessToken: string): Promise<Appointment[]> {
  return request<Appointment[]>('/api/appointments', { accessToken })
}

export function cancelAppointment(accessToken: string, appointmentId: number): Promise<Appointment> {
  return request<Appointment>(`/api/appointments/${appointmentId}/cancel`, {
    method: 'POST',
    accessToken,
  })
}

export function rescheduleAppointment(
  accessToken: string,
  appointmentId: number,
  payload: RescheduleAppointmentPayload,
): Promise<Appointment> {
  return request<Appointment>(`/api/appointments/${appointmentId}/reschedule`, {
    method: 'PUT',
    body: payload,
    accessToken,
  })
}

/** Estado actual de una orden de pago (pantalla de resultado y panel). */
export function getPaymentStatus(
  accessToken: string,
  reference: string,
): Promise<PaymentStatusDetail> {
  return request<PaymentStatusDetail>(`/api/payments/${encodeURIComponent(reference)}`, {
    accessToken,
  })
}

/** Solo con el proveedor Fake: aprueba, rechaza o deja pendiente una orden simulada. */
export function simulatePayment(
  accessToken: string,
  reference: string,
  outcome: SimulationOutcome,
): Promise<PaymentStatusDetail> {
  return request<PaymentStatusDetail>(
    `/api/payments/${encodeURIComponent(reference)}/simulate`,
    {
      method: 'POST',
      body: { outcome },
      accessToken,
    },
  )
}

/** Solo administrador: marca como Atendida una cita Programada ya iniciada. */
export function attendAppointment(accessToken: string, appointmentId: number): Promise<Appointment> {
  return request<Appointment>(`/api/appointments/${appointmentId}/attend`, {
    method: 'POST',
    accessToken,
  })
}
