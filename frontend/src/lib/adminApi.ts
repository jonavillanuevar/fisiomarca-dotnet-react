import type { DashboardData } from '../types/admin'
import { request } from './authApi'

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
