import { ArrowRight, CheckCircle2, LoaderCircle, Search, X } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ServiceCard } from '../components/catalog/ServiceCard'
import { ServiceCardSkeleton } from '../components/catalog/ServiceCardSkeleton'
import { Reveal } from '../components/ui/Reveal'
import { MAX_CART_ITEMS, useCart } from '../context/cart-context'
import { getCategories, getServices } from '../lib/api'
import { formatSoles } from '../lib/format'
import { useApi } from '../lib/useApi'

// El catálogo va de S/ 50 a S/ 100; el slider usa ese rango real en pasos de S/ 5.
const MAX_PRICE = 100
const MIN_PRICE = 50
const PRICE_STEP = 5

function categoryPillClass(active: boolean): string {
  return `rounded-full border px-4 py-2.5 text-[0.78rem] font-bold transition-all duration-200 ${
    active
      ? 'border-electric bg-electric text-white shadow-[0_10px_22px_-10px_rgba(31,91,255,0.8)]'
      : 'border-transparent bg-mist text-muted hover:border-ink/10 hover:text-ink'
  }`
}

export function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { count, isFull } = useCart()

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
  // El slider trabaja con un valor borrador: el filtro se aplica al soltar o al pulsar "Aplicar".
  const [priceDraft, setPriceDraft] = useState(maxPrice)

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

  // Mantiene el borrador del precio alineado con el valor aplicado en la URL.
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    setPriceDraft(maxPrice)
  }, [maxPrice])

  const categories = useApi((signal) => getCategories(signal), [])
  const services = useApi(
    (signal) =>
      getServices(
        {
          search: query || undefined,
          categoryId: categoryId ?? undefined,
          // En el máximo del slider no se envía tope: así se muestran todos los servicios.
          maxPrice: maxPrice < MAX_PRICE ? maxPrice : undefined,
        },
        signal,
      ),
    [query, categoryId, maxPrice],
  )

  const hasFilters = query !== '' || categoryId !== null || maxPrice !== MAX_PRICE
  const hasPendingPrice = priceDraft !== maxPrice

  const clearSearch = () => {
    setSearchText('')
    updateParam('q', null)
  }

  const clearFilters = () => {
    setSearchText('')
    setPriceDraft(MAX_PRICE)
    setSearchParams({}, { replace: true })
  }

  const clampPrice = (value: number) => Math.min(Math.max(value, MIN_PRICE), MAX_PRICE)

  const commitPrice = (value: number) => {
    const next = clampPrice(value)
    if (next === maxPrice) return
    updateParam('precio', next >= MAX_PRICE ? null : String(next))
  }

  const handleApply = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = searchText.trim()
    const nextPrice = clampPrice(priceDraft)

    // Aplica búsqueda y precio en una sola actualización de la URL.
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (trimmed) next.set('q', trimmed)
        else next.delete('q')
        if (nextPrice >= MAX_PRICE) next.delete('precio')
        else next.set('precio', String(nextPrice))
        return next
      },
      { replace: true },
    )
  }

  const resultCount = services.data?.length ?? 0
  const priceFill = ((priceDraft - MIN_PRICE) / (MAX_PRICE - MIN_PRICE)) * 100

  return (
    <div className="bg-white">
      {/* Hero compacto */}
      <section className="relative overflow-hidden bg-navy pb-32 pt-36 text-white lg:pt-44">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full bg-electric/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-electric/10 blur-3xl"
        />
        <div className="v2-container relative">
          <Reveal>
            <span className="v2-chip border border-white/20 bg-white/10 text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-electric-soft" aria-hidden="true" />
              Catálogo
            </span>
            <h1 className="mt-6 max-w-4xl text-[2.5rem] font-extrabold leading-[1] tracking-[-0.045em] sm:text-5xl lg:text-6xl">
              Encuentra el tratamiento
              <span className="block text-electric-soft">que necesitas.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/70">
              Filtra por categoría, precio o palabra clave. Elige hasta {MAX_CART_ITEMS} servicios
              por cita: cada uno se atiende en una sesión de 45 minutos, de lunes a viernes en Los
              Olivos.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="relative bg-white pb-24">
        <div className="v2-container">
          {/* Barra de filtros flotante */}
          <div className="relative z-10 -mt-16 rounded-[2rem] border border-line bg-white p-5 shadow-[0_30px_70px_-38px_rgba(3,15,43,0.5)] sm:p-7">
            <form onSubmit={handleApply}>
              <div className="grid items-end gap-5 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <label htmlFor="buscar-servicio" className="v2-label">
                    Buscar servicio
                  </label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="buscar-servicio"
                      type="search"
                      value={searchText}
                      onChange={(event) => setSearchText(event.target.value)}
                      placeholder="Ej.: cervicalgia, masaje, ACV…"
                      className="v2-input pl-11 pr-11"
                    />
                    {searchText && (
                      <button
                        type="button"
                        onClick={clearSearch}
                        aria-label="Limpiar búsqueda"
                        className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted transition hover:bg-white hover:text-ink"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-4">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="precio-maximo" className="v2-label mb-0">
                      Precio máximo
                    </label>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-extrabold transition-colors ${
                        hasPendingPrice
                          ? 'bg-electric text-white'
                          : 'bg-electric/10 text-electric'
                      }`}
                    >
                      {formatSoles(priceDraft)}
                    </span>
                  </div>
                  <div className="relative mt-4 flex h-6 items-center">
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-line"
                    >
                      <div
                        className="h-full rounded-full bg-electric"
                        style={{ width: `${priceFill}%` }}
                      />
                    </div>
                    <input
                      id="precio-maximo"
                      type="range"
                      min={MIN_PRICE}
                      max={MAX_PRICE}
                      step={PRICE_STEP}
                      value={priceDraft}
                      onChange={(event) => setPriceDraft(Number(event.target.value))}
                      onPointerUp={(event) => commitPrice(Number(event.currentTarget.value))}
                      onTouchEnd={(event) => commitPrice(Number(event.currentTarget.value))}
                      onKeyUp={(event) => commitPrice(Number(event.currentTarget.value))}
                      onBlur={(event) => commitPrice(Number(event.currentTarget.value))}
                      aria-valuetext={`Hasta ${formatSoles(priceDraft)}`}
                      className="relative z-10 h-6 w-full cursor-pointer accent-[#1f5bff]"
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-[11px] font-semibold text-muted">
                    <span>{formatSoles(MIN_PRICE)}</span>
                    <span>{formatSoles(MAX_PRICE)}</span>
                  </div>
                  {hasPendingPrice && (
                    <p className="mt-1 text-[11px] font-semibold text-electric" aria-live="polite">
                      Suelta para aplicar hasta {formatSoles(priceDraft)}
                    </p>
                  )}
                </div>

                <div className="flex gap-2.5 lg:col-span-3 lg:justify-end">
                  <button type="submit" className="v2-btn v2-btn-blue v2-btn-sm flex-1 lg:flex-none">
                    Aplicar
                  </button>
                  <button
                    type="button"
                    onClick={clearFilters}
                    disabled={!hasFilters && !hasPendingPrice}
                    className="v2-btn v2-btn-outline-dark v2-btn-sm flex-1 lg:flex-none"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Limpiar
                  </button>
                </div>

                <div className="lg:col-span-12">
                  <p className="v2-label">Categorías</p>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
                    <button
                      type="button"
                      aria-pressed={categoryId === null}
                      onClick={() => updateParam('categoria', null)}
                      className={categoryPillClass(categoryId === null)}
                    >
                      Todos
                    </button>

                    {categories.loading && !categories.data
                      ? Array.from({ length: 4 }, (_, index) => (
                          <span
                            key={index}
                            aria-hidden="true"
                            className="h-10 w-36 animate-pulse rounded-full bg-mist"
                          />
                        ))
                      : categories.data?.map((category) => (
                          <button
                            key={category.id}
                            type="button"
                            aria-pressed={categoryId === category.id}
                            onClick={() => updateParam('categoria', String(category.id))}
                            className={categoryPillClass(categoryId === category.id)}
                          >
                            {category.name}
                          </button>
                        ))}
                  </div>
                </div>
              </div>
            </form>
          </div>

          {isFull && (
            <div className="mt-8 flex flex-col gap-3 rounded-[1.6rem] border border-electric/20 bg-electric/[0.06] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2.5 text-sm font-semibold leading-relaxed text-ink">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-electric" aria-hidden="true" />
                Tu carrito está completo: {count} de {MAX_CART_ITEMS} servicios (135 min por cita).
                Para agregar otro, quita uno primero.
              </p>
              <Link to="/carrito" className="v2-btn v2-btn-blue v2-btn-sm shrink-0">
                Ver carrito
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}

          {/* Resultados */}
          <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-muted">
              {services.loading && (
                <LoaderCircle className="h-4 w-4 animate-spin text-electric" aria-hidden="true" />
              )}
              <p aria-live="polite">
                {services.loading && !services.data
                  ? 'Cargando servicios…'
                  : services.error
                    ? 'No se pudo cargar el catálogo.'
                    : `${resultCount} ${resultCount === 1 ? 'servicio encontrado' : 'servicios encontrados'}`}
              </p>
            </div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted/70">
              Catálogo FisioMarca
            </p>
          </div>

          <div className="mt-6">
            {services.loading && !services.data ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }, (_, index) => (
                  <ServiceCardSkeleton key={index} />
                ))}
              </div>
            ) : services.error ? (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-[1.8rem] border border-line bg-mist px-6 py-8">
                <span className="text-sm font-semibold text-muted">{services.error}</span>
                <button type="button" className="v2-btn v2-btn-blue v2-btn-sm" onClick={services.reload}>
                  Reintentar
                </button>
              </div>
            ) : services.data && services.data.length === 0 ? (
              <div className="flex flex-col items-center rounded-[2rem] border border-line bg-mist px-6 py-16 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-electric/10 text-electric">
                  <Search className="h-6 w-6" aria-hidden="true" />
                </span>
                <h2 className="mt-5 text-2xl font-extrabold tracking-[-0.03em] text-ink">
                  No encontramos servicios con esos filtros
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
                  Prueba con otra palabra clave, amplía el precio máximo o elige otra categoría.
                </p>
                <button type="button" onClick={clearFilters} className="v2-btn v2-btn-blue v2-btn-sm mt-6">
                  Limpiar filtros
                </button>
              </div>
            ) : (
              <div
                className={`grid gap-6 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${
                  services.loading ? 'opacity-60' : 'opacity-100'
                }`}
              >
                {services.data?.map((service, index) => (
                  <Reveal
                    key={service.id}
                    variant="tilt"
                    delay={(index % 3) * 0.11}
                    className="h-full"
                    amount={0.12}
                  >
                    <ServiceCard service={service} />
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
