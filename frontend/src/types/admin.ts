export interface DashboardSummary {
  totalAppointments: number
  scheduled: number
  attended: number
  cancelled: number
  cancellationRate: number
  revenue: number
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

export interface DashboardData {
  from: string
  to: string
  calendarMonth: string
  summary: DashboardSummary
  bookingsByDay: DashboardDay[]
  topServices: DashboardTopService[]
  upcomingNext24Hours: DashboardUpcomingAppointment[]
  calendar: DashboardDay[]
}
