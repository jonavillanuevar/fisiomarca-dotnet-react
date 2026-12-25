import {
  Clock3,
  LoaderCircle,
  MapPin,
  MessageCircle,
  Search,
  SearchX,
  Sparkles,
  Timer,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ServiceCard } from '../components/catalog/ServiceCard'
import { ServiceCardSkeleton } from '../components/catalog/ServiceCardSkeleton'
import { ButtonIcon } from '../components/ui/Button'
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
  return `rounded-[2px] border px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] transition-all duration-200 ${
    active
      ? 'border-ink bg-ink text-paper shadow-[3px_3px_0_0_#5eead4] hover:-translate-y-0.5'
      : 'border-ink/20 bg-white text-ink/65 hover:-translate-y-0.5 hover:border-ink hover:text-ink'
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
  const priceFill = ((maxPrice - MIN_PRICE) / (MAX_PRICE - MIN_PRICE)) * 100

  return (
    <>
      {/* Portada oscura */}
      <section className="relative isolate overflow-hidden bg-ink text-paper">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="bg-grid-dark absolute inset-0" />
          <div className="absolute -left-20 bottom-0 h-56 w-56 bg-aqua/[0.06]" />
          <div className="absolute -right-8 top-10 h-40 w-40 border border-aqua/25" />
          <div className="absolute right-20 top-20 hidden h-12 w-12 bg-aqua/80 lg:block" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 pb-36 pt-32 sm:px-6 lg:px-8 lg:pb-40 lg:pt-40">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-[2px] border border-paper/20 px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-aqua">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Servicios
            </span>
            <h1 className="mt-6 max-w-4xl font-display text-[2.7rem] font-extrabold uppercase leading-[0.88] tracking-[-0.05em] text-paper [font-stretch:82%] sm:text-5xl lg:text-6xl xl:text-7xl">
              Encuentra el tratamiento{' '}
              <span className="mt-2 inline-block bg-aqua px-2 pb-1.5 pt-0.5 text-[0.82em] leading-[0.95] text-ink">
                que necesitas
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-[15px] leading-[1.7] text-paper/65 sm:text-base">
              Filtra por categoría, precio o palabra clave. Todas nuestras sesiones duran 45 minutos
              y se atienden de lunes a viernes.
            </p>
            <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-3 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-paper/70">
              <li className="inline-flex items-center gap-2">
                <Timer className="h-4 w-4 text-aqua" aria-hidden="true" />
                Sesiones de 45 minutos
              </li>
              <li className="inline-flex items-center gap-2">
                <Clock3 className="h-4 w-4 text-aqua" aria-hidden="true" />
                Lunes a viernes · 7:00 a.m. – 7:00 p.m.
              </li>
              <li className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-aqua" aria-hidden="true" />
                Los Olivos, Lima
              </li>
            </ul>
          </Reveal>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
        {/* Filtros: tarjeta que se superpone al hero */}
        <section
          aria-label="Filtros del catálogo"
          className="relative z-10 -mt-20 rounded-[3px] border border-ink/20 bg-white p-5 shadow-[5px_5px_0_0_#07131c] sm:p-7 lg:-mt-24"
        >
          <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-5">
              <label
                htmlFor="buscar-servicio"
                className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/60"
              >
                Buscar servicio
              </label>
              <div className="relative mt-2.5">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink/40"
                  aria-hidden="true"
                />
                <input
                  id="buscar-servicio"
                  type="search"
                  value={searchText}
                  onChange={(event) => setSearchText(event.target.value)}
                  placeholder="Ej.: cervicalgia, masaje, ACV…"
                  className="w-full rounded-[2px] border border-ink/20 bg-mist/80 py-3 pl-11 pr-11 text-sm font-medium text-ink placeholder:text-ink/40 transition focus:border-ink focus:bg-white"
                />
                {searchText && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-[2px] text-ink/55 transition hover:bg-ink/5 hover:text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="precio-maximo"
                  className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/60"
                >
                  Precio máximo
                </label>
                <span className="rounded-[2px] bg-ink px-2.5 py-1 font-mono text-xs font-semibold text-aqua">
                  {formatSoles(maxPrice)}
                </span>
              </div>
              <div className="relative mt-2.5 h-7">
                {/* Pista plana: tramo tinta hasta el valor y resto en tinta tenue. */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-[1px] bg-ink/10"
                >
                  <div className="h-full bg-ink" style={{ width: `${priceFill}%` }} />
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
                  className="range relative z-10"
                />
              </div>
              <div className="mt-0.5 flex justify-between font-mono text-[10px] font-medium text-ink/50">
                <span>{formatSoles(MIN_PRICE)}</span>
                <span>{formatSoles(MAX_PRICE)}</span>
              </div>
            </div>

            <div className="lg:col-span-3 lg:flex lg:items-end lg:justify-end">
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="btn btn-outline btn-sm btn-icon-left"
                >
                  <ButtonIcon>
                    <X className="h-4 w-4" />
                  </ButtonIcon>
                  Limpiar filtros
                </button>
              )}
            </div>

            <div className="lg:col-span-12">
              <p
                id="categorias-label"
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/60"
              >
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
                        className="h-10 w-36 animate-pulse rounded-[2px] bg-ink/[0.07]"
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
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-ink/65">
            {services.loading ? (
              <LoaderCircle className="h-4 w-4 animate-spin text-ink" aria-hidden="true" />
            ) : null}
            <p aria-live="polite">
              {services.loading && !services.data
                ? 'Cargando servicios…'
                : services.error
                  ? 'No se pudo cargar el catálogo.'
                  : `${resultCount} ${resultCount === 1 ? 'servicio encontrado' : 'servicios encontrados'}`}
            </p>
          </div>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-ink/50">
            Catálogo Temple
          </p>
        </div>

        <div className="mt-5">
          {services.loading && !services.data ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <ServiceCardSkeleton key={index} />
              ))}
            </div>
          ) : services.error ? (
            <ErrorState message={services.error} onRetry={services.reload} />
          ) : services.data && services.data.length === 0 ? (
            <div className="flex flex-col items-center rounded-[3px] border border-ink/15 bg-white px-6 py-16 text-center">
              <span className="grid h-16 w-16 place-items-center rounded-[2px] bg-ink text-aqua shadow-[4px_4px_0_0_#5eead4]">
                <SearchX className="h-7 w-7" aria-hidden="true" />
              </span>
              <h2 className="mt-6 font-display text-2xl font-extrabold uppercase tracking-[-0.03em] text-ink [font-stretch:90%]">
                No encontramos servicios con esos filtros
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-ink/65 sm:text-base">
                Prueba con otra palabra clave, amplía el precio máximo o elige otra categoría.
              </p>
              <button type="button" onClick={clearFilters} className="btn btn-primary btn-sm mt-7">
                <ButtonIcon>
                  <X className="h-4 w-4" />
                </ButtonIcon>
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
        <div className="relative isolate mt-16 overflow-hidden rounded-[3px] border border-paper/15 bg-ink p-7 text-paper sm:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="bg-grid-dark absolute inset-0" />
            <div className="absolute -right-8 -top-8 h-32 w-32 bg-aqua/15" />
            <div className="absolute -bottom-12 left-[18%] h-28 w-28 border border-aqua/35" />
          </div>
          <div className="relative flex flex-col items-start justify-between gap-7 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-extrabold uppercase leading-[0.95] tracking-[-0.03em] [font-stretch:88%] sm:text-3xl">
                ¿No sabes qué servicio{' '}
                <em className="not-italic text-aqua">elegir</em>?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-paper/65 sm:text-base">
                Escríbenos por WhatsApp y te orientamos según tu caso. Te respondemos en horario de
                atención.
              </p>
            </div>
            <a
              href={whatsAppUrl(
                'Hola Temple, necesito orientación para elegir un servicio de fisioterapia.',
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-lg w-full shrink-0 sm:w-auto"
            >
              <ButtonIcon>
                <MessageCircle className="h-4 w-4" />
              </ButtonIcon>
              Escríbenos por WhatsApp
            </a>
          </div>
        </div>
      </div>
    </>
  )
}
