import type { CategoryItem, ServiceCatalogItem } from '../types/catalog'

export interface ServiceFilters {
  search?: string
  categoryId?: number
  maxPrice?: number
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, {
    signal,
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    throw new Error(`No se pudo obtener la información (error ${response.status}).`)
  }

  return (await response.json()) as T
}

/** Llama a GET /api/services con los filtros indicados. */
export function getServices(
  filters: ServiceFilters = {},
  signal?: AbortSignal,
): Promise<ServiceCatalogItem[]> {
  const params = new URLSearchParams()

  if (filters.search) params.set('search', filters.search)
  if (filters.categoryId) params.set('categoryId', String(filters.categoryId))
  if (filters.maxPrice) params.set('maxPrice', String(filters.maxPrice))

  const query = params.toString()

  return getJson<ServiceCatalogItem[]>(`/api/services${query ? `?${query}` : ''}`, signal)
}

/** Llama a GET /api/categories. */
export function getCategories(signal?: AbortSignal): Promise<CategoryItem[]> {
  return getJson<CategoryItem[]>('/api/categories', signal)
}
