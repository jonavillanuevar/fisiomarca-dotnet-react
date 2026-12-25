import { LoaderCircle, X } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ServiceCard } from '../components/catalog/ServiceCard'
import { ServiceCardSkeleton } from '../components/catalog/ServiceCardSkeleton'
import { getCategories, getServices } from '../lib/api'
import { formatSoles } from '../lib/format'
import { useApi } from '../lib/useApi'

const MAX_PRICE = 300
const MIN_PRICE = 30
const PRICE_STEP = 10

export function ServicesPage() {
  // Los filtros viven en la URL para poder compartir enlaces (por ejemplo, desde las categorías de Inicio).
  const [searchParams, setSearchParams] = useSearchParams()

  const query = (searchParams.get('q') ?? '').trim()

  const categoryParam = Number(searchParams.get('categoria'))
  const categoryId =
    Number.isInteger(categoryParam) && categoryParam > 0 ? categoryParam : null

  const priceParam = Number(searchParams.get('precio'))
  const maxPrice =
    Number.isFinite(priceParam) && priceParam > 0
      ? Math.min(Math.max(priceParam, MIN_PRICE), MAX_PRICE)
      : MAX_PRICE

  const [searchText, setSearchText] = useState(searchParams.get('q') ?? '')

  const updateParam = useCallback(
    (key: string, value: string | null) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous)
          if (value) next.set(key, value)
          else next.delete(key)
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  // Debounce del buscador: espera 350 ms desde la última tecla antes de actualizar la URL y la API.
  useEffect(() => {
    const trimmed = searchText.trim()
    if (trimmed === query) return

    const timeout = setTimeout(() => updateParam('q', trimmed || null), 350)
    return () => clearTimeout(timeout)
  }, [searchText, query, updateParam])

  // Si la URL cambia desde fuera (por ejemplo, al limpiar filtros), sincroniza el texto del buscador.
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    setSearchText((current) => (current.trim() === query ? current : query))
  }, [query])

  const categories = useApi((signal) => getCategories(signal), [])
  const services = useApi(
    (signal) =>
      getServices(
        {
          search: query || undefined,
          categoryId: categoryId ?? undefined,
          maxPrice,
        },
        signal,
      ),
    [query, categoryId, maxPrice],
  )

  const hasFilters = query !== '' || categoryId !== null || maxPrice !== MAX_PRICE

  const clearSearch = () => {
    setSearchText('')
    updateParam('q', null)
  }

  const clearFilters = () => {
    setSearchText('')
    setSearchParams({}, { replace: true })
  }

  const handleApply = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = searchText.trim()
    if (trimmed !== query) updateParam('q', trimmed || null)
  }

  const resultCount = services.data?.length ?? 0
  const priceFill = ((maxPrice - MIN_PRICE) / (MAX_PRICE - MIN_PRICE)) * 100

  return (
    <section className="services-page">
      {/* Barra de filtros */}
      <div className="svc-filterbar">
        <form className="svc-filterform" onSubmit={handleApply}>
          <div className="svc-filter-left">
            <label className="svc-label" htmlFor="q">
              Buscar servicio
            </label>
            <div className="svc-searchwrap">
              <input
                id="q"
                name="q"
                type="search"
                className="form-control svc-search"
                style={{ paddingRight: '3.1rem' }}
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Ej: Post operatorio, masaje, ACV..."
              />
              {searchText && (
                <button
                  type="button"
                  className="svc-clearbtn"
                  onClick={clearSearch}
                  aria-label="Limpiar búsqueda"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="svc-filter-right">
            <div className="svc-price-row">
              <label className="svc-price-label block" htmlFor="maxPriceRange">
                Precio máx: <strong>{formatSoles(maxPrice)}</strong>
              </label>
              <div className="relative flex h-10 items-center">
                {/* Pista al estilo del range original: tramo azul hasta el valor. */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-[#dee2e6]"
                >
                  <div
                    className="h-full rounded-full bg-[#0d6efd]"
                    style={{ width: `${priceFill}%` }}
                  />
                </div>
                <input
                  id="maxPriceRange"
                  type="range"
                  className="svc-range relative z-10 m-0"
                  min={MIN_PRICE}
                  max={MAX_PRICE}
                  step={PRICE_STEP}
                  value={maxPrice}
                  onChange={(event) => {
                    const value = Number(event.target.value)
                    updateParam('precio', value >= MAX_PRICE ? null : String(value))
                  }}
                  aria-valuetext={`Hasta ${formatSoles(maxPrice)}`}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary svc-apply">
              Aplicar
            </button>

            <button
              type="button"
              className="btn btn-outline-primary svc-apply"
              onClick={clearFilters}
              disabled={!hasFilters}
              title={hasFilters ? 'Limpiar filtros' : 'No hay filtros activos'}
            >
              Limpiar
            </button>
          </div>
        </form>
      </div>

      {/* Sidebar de categorías + grid de servicios */}
      <div className="svc-layout">
        <aside className="svc-sidebar" aria-label="Categorías">
          <div className="svc-sidebar-title">CATEGORÍAS</div>

          <button
            type="button"
            className={`svc-cat-link${categoryId === null ? ' active' : ''}`}
            aria-pressed={categoryId === null}
            onClick={() => updateParam('categoria', null)}
          >
            Todos los servicios
          </button>

          {categories.loading && !categories.data
            ? Array.from({ length: 5 }, (_, index) => (
                <span
                  key={index}
                  aria-hidden="true"
                  className="mb-2 block h-[46px] w-full animate-pulse rounded-[14px] bg-[#e8eef7]"
                />
              ))
            : categories.data?.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className={`svc-cat-link${categoryId === category.id ? ' active' : ''}`}
                  aria-pressed={categoryId === category.id}
                  onClick={() => updateParam('categoria', String(category.id))}
                >
                  {category.name}
                </button>
              ))}
        </aside>

        <div className="svc-gridwrap">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="svc-count m-0">
              {services.loading && !services.data
                ? 'Cargando servicios…'
                : services.error
                  ? 'No se pudo cargar el catálogo.'
                  : `${resultCount} ${resultCount === 1 ? 'servicio encontrado' : 'servicios encontrados'}`}
            </p>
            {services.loading && (
              <LoaderCircle className="h-4 w-4 animate-spin text-[#0d6efd]" aria-hidden="true" />
            )}
          </div>

          {services.loading && !services.data ? (
            <div className="svc-grid" aria-hidden="true">
              {Array.from({ length: 6 }, (_, index) => (
                <ServiceCardSkeleton key={index} />
              ))}
            </div>
          ) : services.error ? (
            <div className="svc-empty flex flex-wrap items-center justify-between gap-3">
              <span>{services.error}</span>
              <button type="button" className="btn btn-primary btn-sm" onClick={services.reload}>
                Reintentar
              </button>
            </div>
          ) : services.data && services.data.length === 0 ? (
            <div className="svc-empty">
              No se encontraron servicios con esos filtros.
              {hasFilters && (
                <button
                  type="button"
                  className="fm-link ml-2 bg-transparent p-0 text-sm"
                  onClick={clearFilters}
                >
                  Limpiar filtros
                </button>
              )}
            </div>
          ) : (
            <div
              className={`svc-grid transition-opacity ${services.loading ? 'opacity-60' : 'opacity-100'}`}
              aria-live="polite"
            >
              {services.data?.map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
