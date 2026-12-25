import { LoaderCircle, MessageCircle, Search, SearchX, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ServiceCard } from '../components/catalog/ServiceCard'
import { ServiceCardSkeleton } from '../components/catalog/ServiceCardSkeleton'
import { ErrorState } from '../components/ui/ErrorState'
import { Reveal } from '../components/ui/Reveal'
import { getCategories, getServices } from '../lib/api'
import { whatsAppUrl } from '../lib/constants'
import { formatSoles } from '../lib/format'
import { useApi } from '../lib/useApi'

const MAX_PRICE = 300
const MIN_PRICE = 30
const PRICE_STEP = 10

function chipClass(active: boolean): string {
  return `rounded-full px-4 py-2 text-sm font-semibold transition ${
    active
      ? 'bg-primary text-white shadow-sm shadow-primary/25'
      : 'bg-white text-ink/70 ring-1 ring-ink/10 hover:text-ink hover:ring-primary/30'
  }`
}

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

  const resultCount = services.data?.length ?? 0

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink/5 bg-white/60">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-teal/15 blur-3xl"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <Reveal>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Servicios</p>
            <h1 className="mt-3 max-w-3xl text-3xl font-extrabold tracking-tight text-ink sm:text-4xl lg:text-5xl">
              Encuentra el tratamiento que necesitas
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink/65 sm:text-lg">
              Filtra por categoría, precio o palabra clave. Todas nuestras sesiones duran 45 minutos
              y se atienden de lunes a viernes.
            </p>
          </Reveal>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        {/* Filtros */}
        <section
          aria-label="Filtros del catálogo"
          className="rounded-3xl border border-ink/5 bg-white p-5 shadow-sm shadow-ink/5 sm:p-6"
        >
          <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-5">
              <label
                htmlFor="buscar-servicio"
                className="block text-sm font-semibold text-ink"
              >
                Buscar servicio
              </label>
              <div className="relative mt-2">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40"
                  aria-hidden="true"
                />
                <input
                  id="buscar-servicio"
                  type="search"
                  value={searchText}
                  onChange={(event) => setSearchText(event.target.value)}
                  placeholder="Ej.: cervicalgia, masaje, ACV…"
                  className="w-full rounded-full border border-ink/10 bg-mist py-2.5 pl-11 pr-10 text-sm text-ink placeholder:text-ink/40 transition focus:border-primary focus:bg-white"
                />
                {searchText && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-ink/50 transition hover:bg-ink/5 hover:text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="precio-maximo" className="text-sm font-semibold text-ink">
                  Precio máximo
                </label>
                <span className="text-sm font-bold text-primary">{formatSoles(maxPrice)}</span>
              </div>
              <input
                id="precio-maximo"
                type="range"
                min={MIN_PRICE}
                max={MAX_PRICE}
                step={PRICE_STEP}
                value={maxPrice}
                onChange={(event) => {
                  const value = Number(event.target.value)
                  updateParam('precio', value >= MAX_PRICE ? null : String(value))
                }}
                aria-valuetext={`Hasta ${formatSoles(maxPrice)}`}
                className="mt-4 w-full cursor-pointer accent-primary"
              />
              <div className="mt-1 flex justify-between text-xs text-ink/50">
                <span>{formatSoles(MIN_PRICE)}</span>
                <span>{formatSoles(MAX_PRICE)}</span>
              </div>
            </div>

            <div className="lg:col-span-3 lg:flex lg:items-end lg:justify-end">
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-ink/70 ring-1 ring-ink/10 transition hover:bg-mist hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Limpiar filtros
                </button>
              )}
            </div>

            <div className="lg:col-span-12">
              <p id="categorias-label" className="text-sm font-semibold text-ink">
                Categorías
              </p>
              <div
                role="group"
                aria-labelledby="categorias-label"
                className="mt-3 flex flex-wrap gap-2"
              >
                <button
                  type="button"
                  aria-pressed={categoryId === null}
                  onClick={() => updateParam('categoria', null)}
                  className={chipClass(categoryId === null)}
                >
                  Todos
                </button>

                {categories.loading && !categories.data
                  ? Array.from({ length: 4 }, (_, index) => (
                      <span
                        key={index}
                        aria-hidden="true"
                        className="h-9 w-36 animate-pulse rounded-full bg-ink/10"
                      />
                    ))
                  : categories.data?.map((category) => (
                      <button
                        key={category.id}
                        type="button"
                        aria-pressed={categoryId === category.id}
                        onClick={() => updateParam('categoria', String(category.id))}
                        className={chipClass(categoryId === category.id)}
                      >
                        {category.name}
                      </button>
                    ))}
              </div>
            </div>
          </div>
        </section>

        {/* Resultados */}
        <div className="mt-8 flex items-center gap-2 text-sm font-medium text-ink/65">
          {services.loading ? (
            <LoaderCircle className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
          ) : null}
          <p aria-live="polite">
            {services.loading && !services.data
              ? 'Cargando servicios…'
              : services.error
                ? 'No se pudo cargar el catálogo.'
                : `${resultCount} ${resultCount === 1 ? 'servicio encontrado' : 'servicios encontrados'}`}
          </p>
        </div>

        <div className="mt-4">
          {services.loading && !services.data ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <ServiceCardSkeleton key={index} />
              ))}
            </div>
          ) : services.error ? (
            <ErrorState message={services.error} onRetry={services.reload} />
          ) : services.data && services.data.length === 0 ? (
            <div className="flex flex-col items-center rounded-3xl border border-ink/5 bg-white px-6 py-14 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                <SearchX className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-5 text-lg font-bold text-ink">
                No encontramos servicios con esos filtros
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-ink/65">
                Prueba con otra palabra clave, amplía el precio máximo o elige otra categoría.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
              >
                Limpiar filtros
              </button>
            </div>
          ) : (
            <div
              className={`grid gap-6 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${
                services.loading ? 'opacity-60' : 'opacity-100'
              }`}
            >
              {services.data?.map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          )}
        </div>

        {/* Ayuda para elegir */}
        <div className="mt-12 flex flex-col items-start justify-between gap-5 rounded-3xl border border-ink/5 bg-primary/5 p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-ink">
              ¿No sabes qué servicio elegir?
            </h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-ink/65">
              Escríbenos por WhatsApp y te orientamos según tu caso. Te respondemos en horario de
              atención.
            </p>
          </div>
          <a
            href={whatsAppUrl(
              'Hola FisioMarca, necesito orientación para elegir un servicio de fisioterapia.',
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Escríbenos por WhatsApp
          </a>
        </div>
      </div>
    </>
  )
}
