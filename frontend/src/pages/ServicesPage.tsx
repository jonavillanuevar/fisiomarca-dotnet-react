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
  return `rounded-xl border px-4 py-2.5 text-sm font-bold transition-all duration-200 ${
    active
      ? 'border-ocean bg-ocean text-white shadow-[3px_3px_0_0_#071826] hover:-translate-y-0.5 hover:bg-primary'
      : 'border-ink/10 bg-white text-ink/60 hover:-translate-y-0.5 hover:border-ocean/40 hover:text-primary'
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
      <section className="relative isolate overflow-hidden bg-night text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="bg-grid-dark absolute inset-0" />
          <div className="absolute -left-28 -top-32 h-[30rem] w-[30rem] rounded-full bg-aqua/[0.07]" />
          <div className="absolute -right-24 top-6 h-[26rem] w-[26rem] rounded-full border-[40px] border-coral/20" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 pb-36 pt-32 sm:px-6 lg:px-8 lg:pb-40 lg:pt-40">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-aqua backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Servicios
            </span>
            <h1 className="mt-6 max-w-4xl text-[2.5rem] font-extrabold leading-[1] tracking-[-0.04em] sm:text-5xl lg:text-6xl xl:text-7xl">
              Encuentra el tratamiento{' '}
              <span className="block font-display text-[1.1em] font-normal italic leading-[0.95] tracking-[-0.01em] text-aqua">
                que necesitas
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/65 sm:text-lg">
              Filtra por categoría, precio o palabra clave. Todas nuestras sesiones duran 45 minutos
              y se atienden de lunes a viernes.
            </p>
            <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-white/70">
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
          className="relative z-10 -mt-20 rounded-[2rem] border border-ink/[0.06] bg-white p-5 shadow-[0_40px_80px_-40px_rgba(7,24,38,0.35)] sm:p-7 lg:-mt-24"
        >
          <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-5">
              <label
                htmlFor="buscar-servicio"
                className="block text-[11px] font-bold uppercase tracking-[0.18em] text-ink/50"
              >
                Buscar servicio
              </label>
              <div className="relative mt-2.5">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink/35"
                  aria-hidden="true"
                />
                <input
                  id="buscar-servicio"
                  type="search"
                  value={searchText}
                  onChange={(event) => setSearchText(event.target.value)}
                  placeholder="Ej.: cervicalgia, masaje, ACV…"
                  className="w-full rounded-2xl border border-ink/10 bg-mist/80 py-3 pl-11 pr-11 text-sm font-medium text-ink placeholder:text-ink/35 transition focus:border-ocean focus:bg-white"
                />
                {searchText && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-ink/45 transition hover:bg-ink/5 hover:text-ink"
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
                  className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink/50"
                >
                  Precio máximo
                </label>
                <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-sm font-extrabold text-primary">
                  {formatSoles(maxPrice)}
                </span>
              </div>
              <div className="relative mt-2.5 h-7">
                {/* Pista plana: tramo océano hasta el valor y resto en tinta tenue. */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-full bg-ink/10"
                >
                  <div
                    className="h-full rounded-full bg-ocean"
                    style={{ width: `${priceFill}%` }}
                  />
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
              <div className="mt-0.5 flex justify-between text-xs font-medium text-ink/45">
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
                className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink/50"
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
                        className="h-10 w-36 animate-pulse rounded-xl bg-ink/[0.07]"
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
          <div className="flex items-center gap-2.5 text-sm font-semibold text-ink/60">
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
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-ink/35">
            Catálogo FisioMarca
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
            <div className="flex flex-col items-center rounded-[2rem] border border-ink/[0.06] bg-white px-6 py-16 text-center shadow-[0_24px_60px_-40px_rgba(7,24,38,0.4)]">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-primary text-white shadow-[4px_4px_0_0_#071826]">
                <SearchX className="h-7 w-7" aria-hidden="true" />
              </span>
              <h2 className="mt-6 text-2xl font-extrabold tracking-[-0.03em] text-ink">
                No encontramos servicios con esos filtros
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-ink/60 sm:text-base">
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
        <div className="relative isolate mt-16 overflow-hidden rounded-[2rem] bg-night p-7 text-white shadow-[0_40px_80px_-45px_rgba(4,16,26,0.9)] sm:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="bg-grid-dark absolute inset-0" />
            <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-aqua/[0.08]" />
            <div className="absolute -bottom-28 left-[18%] h-64 w-64 rounded-full border-[24px] border-coral/20" />
          </div>
          <div className="relative flex flex-col items-start justify-between gap-7 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-3xl">
                ¿No sabes qué servicio{' '}
                <em className="font-display font-normal italic text-aqua">elegir</em>?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/65 sm:text-base">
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
