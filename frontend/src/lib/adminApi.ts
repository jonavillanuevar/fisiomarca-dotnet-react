import type {
  AdminAppointmentFilters,
  AdminAppointmentList,
  AdminCategoryItem,
  AdminClientList,
  AdminServiceItem,
  DashboardData,
  ExportFormat,
  SaveServicePayload,
} from '../types/admin'
import { ApiError, request } from './authApi'

export interface DashboardQuery {
  from: string
  to: string
  month?: string
}

/** Indicadores del dashboard de administración para un rango en hora de Lima. */
export function getDashboard(accessToken: string, query: DashboardQuery): Promise<DashboardData> {
  const params = new URLSearchParams({ from: query.from, to: query.to })
  if (query.month) params.set('month', query.month)

  return request<DashboardData>(`/api/admin/dashboard?${params.toString()}`, { accessToken })
}

export function getAdminServices(accessToken: string): Promise<AdminServiceItem[]> {
  return request<AdminServiceItem[]>('/api/admin/services', { accessToken })
}

export function getAdminCategories(accessToken: string): Promise<AdminCategoryItem[]> {
  return request<AdminCategoryItem[]>('/api/admin/categories', { accessToken })
}

export function createAdminService(
  accessToken: string,
  payload: SaveServicePayload,
): Promise<AdminServiceItem> {
  return request<AdminServiceItem>('/api/admin/services', {
    method: 'POST',
    body: payload,
    accessToken,
  })
}

export function updateAdminService(
  accessToken: string,
  serviceId: number,
  payload: SaveServicePayload,
): Promise<AdminServiceItem> {
  return request<AdminServiceItem>(`/api/admin/services/${serviceId}`, {
    method: 'PUT',
    body: payload,
    accessToken,
  })
}

export function getAdminClients(
  accessToken: string,
  search?: string,
  page = 1,
  pageSize = 10,
): Promise<AdminClientList> {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
  if (search) params.set('search', search)
  return request<AdminClientList>(`/api/admin/clients?${params.toString()}`, { accessToken })
}

function appointmentParams(filters: AdminAppointmentFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)
  if (filters.status) params.set('status', filters.status)
  if (filters.search) params.set('search', filters.search)
  if (filters.serviceId) params.set('serviceId', String(filters.serviceId))
  if (filters.page) params.set('page', String(filters.page))
  if (filters.pageSize) params.set('pageSize', String(filters.pageSize))
  return params
}

export function getAdminAppointments(
  accessToken: string,
  filters: AdminAppointmentFilters,
): Promise<AdminAppointmentList> {
  const query = appointmentParams(filters).toString()
  return request<AdminAppointmentList>(`/api/admin/appointments${query ? `?${query}` : ''}`, {
    accessToken,
  })
}

/** Descarga el reporte PDF/Excel de reservas con los filtros activos. */
export async function downloadAdminAppointmentsReport(
  accessToken: string,
  format: ExportFormat,
  filters: AdminAppointmentFilters,
): Promise<void> {
  const params = appointmentParams(filters)
  params.set('format', format)
  const response = await fetch(`/api/admin/appointments/export?${params.toString()}`, {
    headers: {
      Accept: format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      Authorization: `Bearer ${accessToken}`,
    },
  })

  if (!response.ok) {
    let message = 'No se pudo generar el reporte. Inténtalo de nuevo.'
    try {
      const data = (await response.json()) as { message?: string }
      if (data.message) message = data.message
    } catch {
      // Respuesta sin JSON: se conserva el mensaje genérico.
    }
    throw new ApiError(response.status, message)
  }

  const disposition = response.headers.get('Content-Disposition') ?? ''
  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(disposition)
  const plainMatch = /filename="?([^";]+)"?/i.exec(disposition)
  const fileName = decodeURIComponent(utf8Match?.[1] ?? plainMatch?.[1] ?? `reservas-fisiomarca.${format}`)

  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
