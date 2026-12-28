import type { PaymentStatus } from './appointments'

export interface DashboardSummary {
  totalAppointments: number
  scheduled: number
  attended: number
  cancelled: number
  cancellationRate: number
  revenue: number
  collected: number
}

export interface DashboardDay {
  date: string
  total: number
  scheduled: number
  attended: number
  cancelled: number
}

export interface DashboardTopService {
  serviceId: number
  serviceName: string
  total: number
  attended: number
  revenue: number
}

export interface DashboardUpcomingAppointment {
  id: number
  serviceName: string
  servicePrice: number
  startUtc: string
  endUtc: string
  status: 'Programada' | 'Atendida' | 'Cancelada'
  clientName: string
  clientPhone: string | null
}

export interface DashboardCalendarEvent {
  id: number
  serviceName: string
  clientName: string
  clientPhone: string | null
  servicePrice: number
  startUtc: string
  endUtc: string
  status: 'Programada' | 'Atendida' | 'Cancelada'
  notes: string | null
}

export interface DashboardData {
  from: string
  to: string
  calendarMonth: string
  summary: DashboardSummary
  bookingsByDay: DashboardDay[]
  topServices: DashboardTopService[]
  upcomingNext24Hours: DashboardUpcomingAppointment[]
  calendar: DashboardDay[]
  calendarEvents: DashboardCalendarEvent[]
}

export interface AdminClient {
  id: string
  fullName: string
  email: string
  phone: string | null
  totalAppointments: number
  scheduled: number
  attended: number
  cancelled: number
  revenue: number
  nextAppointmentUtc: string | null
  lastAppointmentUtc: string | null
}

export interface AdminClientList {
  clients: AdminClient[]
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}

export interface AdminServiceItem {
  id: number
  name: string
  description: string | null
  price: number
  imageUrl: string | null
  categoryId: number | null
  categoryName: string | null
  isActive: boolean
}

export interface AdminCategoryItem {
  id: number
  name: string
  isActive: boolean
}

export interface SaveServicePayload {
  name: string
  description: string | null
  price: number
  categoryId: number | null
  imageUrl: string | null
  isActive: boolean
}

export interface AdminAppointment {
  id: number
  clientId: string
  clientName: string
  clientEmail: string
  clientPhone: string | null
  serviceId: number
  serviceName: string
  servicePrice: number
  startUtc: string
  endUtc: string
  status: 'PendientePago' | 'Programada' | 'Atendida' | 'Cancelada'
  notes: string | null
  createdAtUtc: string
  canCancel: boolean
  canReschedule: boolean
  canAttend: boolean
  paymentReference: string | null
  paymentStatus: PaymentStatus | null
  refundedAmount: number
}

export interface AdminAppointmentList {
  from: string
  to: string
  appointments: AdminAppointment[]
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}

export interface AdminAppointmentFilters {
  from?: string
  to?: string
  status?: string
  search?: string
  serviceId?: number
  page?: number
  pageSize?: number
}

export type ExportFormat = 'pdf' | 'xlsx'
