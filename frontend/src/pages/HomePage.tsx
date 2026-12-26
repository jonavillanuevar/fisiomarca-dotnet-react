import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CountUp } from '../components/ui/CountUp'
import { ParallaxImage } from '../components/ui/ParallaxImage'
import { Reveal } from '../components/ui/Reveal'
import { MAX_CART_ITEMS, useCart } from '../context/cart-context'
import { getCategories, getServices } from '../lib/api'
import { CLINIC, whatsAppUrl } from '../lib/constants'
import { formatSoles } from '../lib/format'
import { handleSpotlightMove } from '../lib/spotlight'
import { useApi } from '../lib/useApi'

const steps = [
  {
    number: '01',
    title: 'Evaluación personalizada',
    description:
      'Escuchamos tu caso, exploramos tu movilidad y definimos objetivos claros antes de empezar.',
  },
  {
    number: '02',
    title: 'Tratamiento a tu medida',
    description:
      'Combinamos terapia manual, ejercicio terapéutico y educación para aliviar el dolor y recuperar función.',
  },
  {
    number: '03',
    title: 'Seguimiento y confianza',
    description:
      'Medimos avances en cada sesión y te damos herramientas para mantenerte activo después del alta.',
  },
]

const highlights = [
  'Evaluación clínica personalizada',
  'Tratamientos basados en evidencia',
  'Acompañamiento en cada etapa',
]

export function HomePage() {
  const { add, has, isFull, count } = useCart()
  const services = useApi((signal) => getServices({}, signal), [])
  const categories = useApi((signal) => getCategories(signal), [])

  const bookTo = '/servicios'

  const featuredServices = services.data?.slice(0, 4) ?? []
  const cats = categories.data ?? []

  const [contact, setContact] = useState({ name: '', phone: '', service: '', message: '' })
  const [contactError, setContactError] = useState<string | null>(null)
  const [contactSent, setContactSent] = useState(false)

  function handleContactSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = contact.name.trim()
    const phone = contact.phone.trim()

    if (!name || !phone) {
      setContactError('Ingresa tu nombre y un teléfono de contacto para poder ayudarte.')
      setContactSent(false)
      return
    }

    setContactError(null)
    const message = [
      `Hola FisioMarca, soy ${name}.`,
      `Mi teléfono es ${phone}.`,
      contact.service ? `Me interesa el servicio de ${contact.service}.` : '',
      contact.message.trim() ? `Detalle: ${contact.message.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' ')

    window.open(whatsAppUrl(message), '_blank', 'noopener,noreferrer')
    setContactSent(true)
  }

  return (
    <div className="bg-white">
      {/* ================= HERO ================= */}
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-navy text-white">
        <img
          src="/images/home/baner.webp"
          alt="Terapeuta realizando una sesión de fisioterapia"
          className="absolute inset-0 h-full w-full -scale-x-100 object-cover object-center"
          fetchPriority="high"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-navy-deep via-navy-deep/85 to-navy/15" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-navy-deep/90 via-transparent to-navy/10" />

        <div className="v2-container relative flex flex-1 flex-col justify-end pb-12 pt-36 sm:pb-16 lg:pb-20 lg:pt-40">
          <div className="grid items-end gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <Reveal>
                <span className="v2-chip border border-white/20 bg-white/10 text-white backdrop-blur-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-electric-soft" aria-hidden="true" />
                  Fisioterapia y rehabilitación · Los Olivos, Lima
                </span>
              </Reveal>

              <Reveal delay={0.06}>
                <h1 className="v2-hero-title mt-6 max-w-4xl">
                  Recupera tu movimiento.
                  <span className="block text-electric-soft">Vuelve a sentirte bien.</span>
                </h1>
              </Reveal>

              <Reveal delay={0.12}>
                <p className="mt-6 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
                  Evaluamos tu caso, diseñamos un plan a tu medida y te acompañamos con terapias
                  seguras y sesiones de 45 minutos en Los Olivos.
                </p>
              </Reveal>
            </div>

            <div className="lg:col-span-4 lg:flex lg:flex-col lg:items-end">
              <Reveal delay={0.18} className="w-full lg:w-auto">
                <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-stretch">
                  <Link to={bookTo} className="v2-btn v2-btn-white v2-btn-lg w-full sm:w-auto">
                    Reservar cita
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/servicios"
                    className="v2-btn v2-btn-outline-light v2-btn-lg w-full sm:w-auto"
                  >
                    Ver servicios
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
                <p className="mt-4 flex items-center gap-2 text-xs font-semibold text-white/65 lg:justify-end">
                  <MapPin className="h-3.5 w-3.5 text-electric-soft" aria-hidden="true" />
                  {CLINIC.address}
                </p>
              </Reveal>
            </div>
          </div>

          <Reveal delay={0.24}>
            <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/15 pt-6 text-xs font-semibold uppercase tracking-[0.12em] text-white/60">
              <span className="inline-flex items-center gap-2">
                <Clock3 className="h-4 w-4 text-electric-soft" aria-hidden="true" />
                Sesiones de 45 minutos
              </span>
              <span>Lunes a viernes · 7:00 a.m. – 7:00 p.m.</span>
              <span className="hidden sm:inline">Evaluación · Terapia · Seguimiento</span>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ================= QUIÉNES SOMOS ================= */}
      <section id="nosotros" className="relative scroll-mt-24 overflow-hidden bg-navy py-24 text-white lg:py-32">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-32 top-20 h-96 w-96 rounded-full bg-electric/20 blur-3xl"
        />
        <div className="v2-container relative">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <Reveal>
                <span className="v2-eyebrow text-electric-soft">
                  <span className="h-1.5 w-1.5 rounded-full bg-electric-soft" aria-hidden="true" />
                  Quiénes somos
                </span>
              </Reveal>
              <Reveal delay={0.05}>
                <h2 className="v2-section-title mt-5 max-w-4xl">
                  Recuperar tu movimiento no tiene que ser un problema.
                  <span className="block text-electric-soft">Nosotros nos ocupamos de todo.</span>
                </h2>
              </Reveal>
            </div>
            <Reveal delay={0.1}>
              <Link to="/nosotros" className="v2-btn v2-btn-outline-light v2-btn-sm">
                Conócenos
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Reveal>
          </div>

          <div className="mt-14 grid gap-10 lg:grid-cols-12 lg:gap-12">
            <Reveal variant="tilt" className="lg:col-span-5">
              <div
                className="v2-spotlight group relative overflow-hidden rounded-[2.2rem] border border-white/10 bg-navy-soft transition-colors duration-300 hover:border-electric-soft/50"
                onMouseMove={handleSpotlightMove}
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden">
                  <ParallaxImage
                    src="/images/nosotros/doc.webp"
                    alt="Terapeuta de FisioMarca atendiendo a un paciente"
                    distance={10}
                    className="relative h-full w-full"
                  />
                </div>
                <div aria-hidden="true" className="absolute inset-0 z-[1] bg-gradient-to-t from-navy-deep/80 via-transparent to-transparent" />
                <span className="v2-chip absolute left-5 top-5 z-[2] bg-white/95 text-navy">
                  Fisioterapia integral
                </span>
                <div className="absolute bottom-5 left-5 right-5 z-[2] flex items-center justify-between gap-3">
                  <span className="text-sm font-bold text-white">Atención humana y profesional</span>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-navy">
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.08} className="flex flex-col justify-between lg:col-span-7">
              <div>
                <p className="max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg">
                  En FisioMarca somos un centro especializado en fisioterapia y rehabilitación
                  integral. Combinamos evaluación clínica, terapia manual, ejercicio terapéutico y
                  educación para que vuelvas a moverte con confianza.
                </p>

                <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                  {highlights.map((item) => (
                    <li key={item} className="flex items-center gap-2.5 text-sm font-semibold text-white/85">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-electric-soft" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>

                <div className="mt-10 rounded-[1.6rem] border border-white/10 bg-white/[0.04] p-5 sm:p-6">
                  <p className="text-sm leading-relaxed text-white/70">
                    “No se trata solo de aliviar el dolor: queremos que entiendas tu cuerpo, recuperes
                    fuerza y puedas sostener los avances en el tiempo.”
                  </p>
                  <p className="mt-3 text-xs font-bold uppercase tracking-[0.14em] text-electric-soft">
                    Equipo FisioMarca
                  </p>
                </div>
              </div>

              <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-white/10 pt-7">
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/45">
                    Sesión
                  </dt>
                  <dd className="mt-1.5 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
                    <CountUp
                      value={45}
                      suffix=" min"
                      suffixClassName="text-base font-bold text-electric-soft"
                    />
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/45">
                    Especialidades
                  </dt>
                  <dd className="mt-1.5 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
                    <CountUp value={categories.data?.length ?? 5} />
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/45">
                    Tratamientos
                  </dt>
                  <dd className="mt-1.5 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
                    <CountUp value={services.data?.length ?? 14} />
                  </dd>
                </div>
              </dl>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ================= SERVICIOS ================= */}
      <section id="servicios" className="scroll-mt-24 bg-white py-24 text-ink lg:py-32">
        <div className="v2-container">
          <div className="grid items-end gap-6 lg:grid-cols-12">
            <Reveal className="lg:col-span-8">
              <span className="v2-eyebrow text-electric">
                <span className="h-1.5 w-1.5 rounded-full bg-electric" aria-hidden="true" />
                Servicios
              </span>
              <h2 className="v2-section-title mt-5 max-w-3xl">
                Todo lo que tu recuperación necesita, en un solo lugar.
              </h2>
            </Reveal>
            <Reveal delay={0.08} className="lg:col-span-4">
              <p className="text-base leading-relaxed text-muted">
                Tratamientos de fisioterapia, rehabilitación y terapias manuales para aliviar el dolor
                y recuperar tu bienestar.
              </p>
              <Link to="/servicios" className="v2-btn v2-btn-outline-dark mt-5">
                Ver todos los servicios
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Reveal>
          </div>

          {isFull && (
            <div className="mt-8 flex flex-col gap-3 rounded-[1.6rem] border border-electric/20 bg-electric/[0.06] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2.5 text-sm font-semibold leading-relaxed text-ink">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-electric" aria-hidden="true" />
                Tu carrito está completo: {count} de {MAX_CART_ITEMS} servicios (135 min por
                cita). Para agregar otro, quita uno primero.
              </p>
              <Link to="/carrito" className="v2-btn v2-btn-blue v2-btn-sm shrink-0">
                Ver carrito
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}

          <div className="mt-12">
            {services.loading && !services.data ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
                {Array.from({ length: 4 }, (_, index) => (
                  <div key={index} className="animate-pulse">
                    <div className="aspect-[4/5] rounded-[1.9rem] bg-mist" />
                    <div className="mt-5 h-5 w-2/3 rounded-full bg-mist" />
                    <div className="mt-3 h-3.5 w-full rounded-full bg-mist" />
                  </div>
                ))}
              </div>
            ) : services.error ? (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-[1.8rem] border border-line bg-mist px-6 py-8">
                <div className="flex items-center gap-3 text-sm font-semibold text-muted">
                  <LoaderCircle className="h-4 w-4 text-electric" aria-hidden="true" />
                  {services.error}
                </div>
                <button type="button" className="v2-btn v2-btn-blue v2-btn-sm" onClick={services.reload}>
                  Reintentar
                </button>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {featuredServices.map((service, index) => {
                  const inCart = has(service.id)
                  const limitReached = isFull && !inCart

                  return (
                    <Reveal key={service.id} delay={index * 0.12} variant="tilt" className="h-full">
                      <button
                        type="button"
                        onClick={() => add(service)}
                        disabled={limitReached}
                        onMouseMove={handleSpotlightMove}
                        aria-label={
                          inCart
                            ? `${service.name} ya está en el carrito`
                            : limitReached
                              ? `${service.name}: máximo 3 servicios por cita`
                              : `Agregar ${service.name} al carrito`
                        }
                        className="v2-spotlight v2-spotlight-light group flex h-full w-full flex-col rounded-[1.9rem] text-left transition duration-300 hover:-translate-y-1.5 disabled:cursor-not-allowed"
                      >
                        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[1.9rem] bg-mist transition-shadow duration-500 group-hover:shadow-[0_30px_60px_-30px_rgba(31,91,255,0.45)]">
                          {service.imageUrl ? (
                            <div className="absolute inset-0 transition duration-700 ease-out group-hover:scale-[1.04]">
                              <ParallaxImage
                                src={service.imageUrl}
                                alt={service.name}
                                distance={10}
                                className="relative h-full w-full"
                              />
                            </div>
                          ) : (
                            <div className="flex h-full items-center justify-center text-sm text-muted">
                              Sin imagen
                            </div>
                          )}
                          <span className="v2-chip absolute left-4 top-4 z-[2] max-w-[calc(100%-2rem)] truncate bg-white/95 text-navy">
                            {service.categoryName ?? 'Fisioterapia'}
                          </span>
                          <span className="v2-chip absolute bottom-4 left-4 z-[2] bg-navy/90 text-white">
                            {formatSoles(service.price)}
                          </span>
                          {inCart && (
                            <span className="v2-chip absolute bottom-4 right-4 z-[2] bg-electric text-white">
                              <Check className="h-3 w-3" aria-hidden="true" />
                              En el carrito
                            </span>
                          )}
                          {limitReached && (
                            <span className="v2-chip absolute bottom-4 right-4 z-[2] bg-navy/90 text-white">
                              Máximo 3
                            </span>
                          )}
                        </div>

                        <div className="mt-5 flex w-full items-start justify-between gap-4 px-1">
                          <div>
                            <h3 className="text-xl font-extrabold leading-tight tracking-[-0.03em] text-ink">
                              {service.name}
                            </h3>
                            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
                              {service.description ?? 'Tratamiento fisioterapéutico especializado.'}
                            </p>
                          </div>
                          <span
                            className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full border transition duration-300 group-hover:-translate-y-0.5 ${
                              inCart
                                ? 'border-electric bg-electric text-white'
                                : 'border-ink/10 text-ink group-hover:border-electric group-hover:bg-electric group-hover:text-white'
                            }`}
                          >
                            {inCart ? (
                              <Check className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                            )}
                          </span>
                        </div>
                      </button>
                    </Reveal>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================= ESPECIALIDADES (BENTO OSCURO) ================= */}
      <section className="relative overflow-hidden bg-navy py-24 text-white lg:py-32">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full bg-electric/25 blur-3xl"
        />
        <div className="v2-container relative">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <Reveal>
              <span className="v2-eyebrow text-electric-soft">
                <span className="h-1.5 w-1.5 rounded-full bg-electric-soft" aria-hidden="true" />
                Especialidades
              </span>
              <h2 className="v2-section-title mt-5 max-w-3xl">
                Áreas de atención para cada etapa.
              </h2>
            </Reveal>
            <Reveal delay={0.08}>
              <Link to="/servicios" className="v2-btn v2-btn-outline-light v2-btn-sm">
                Ver catálogo completo
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Reveal>
          </div>

          <div className="mt-12">
            {categories.loading && !categories.data ? (
              <div className="grid gap-4 lg:grid-cols-12" aria-hidden="true">
                <div className="min-h-[320px] animate-pulse rounded-[2rem] bg-white/[0.06] lg:col-span-5 lg:row-span-2 lg:min-h-[560px]" />
                <div className="min-h-[260px] animate-pulse rounded-[2rem] bg-white/[0.06] lg:col-span-7" />
                <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
                  <div className="min-h-[240px] animate-pulse rounded-[2rem] bg-white/[0.06]" />
                  <div className="min-h-[240px] animate-pulse rounded-[2rem] bg-white/[0.06]" />
                </div>
              </div>
            ) : categories.error ? (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-[1.8rem] border border-white/10 bg-white/[0.05] px-6 py-8">
                <span className="text-sm font-semibold text-white/70">{categories.error}</span>
                <button type="button" className="v2-btn v2-btn-white v2-btn-sm" onClick={categories.reload}>
                  Reintentar
                </button>
              </div>
            ) : cats.length > 0 ? (
              <div className="grid gap-4 lg:grid-cols-12">
                {/* Tarjeta grande izquierda */}
                <Reveal variant="tilt" className="lg:col-span-5 lg:row-span-2">
                  <Link
                    to={`/servicios?categoria=${cats[0].id}`}
                    onMouseMove={handleSpotlightMove}
                    className="v2-spotlight group relative flex h-full min-h-[320px] flex-col justify-end overflow-hidden rounded-[2rem] bg-navy-soft ring-1 ring-white/10 transition duration-300 hover:-translate-y-1.5 hover:ring-electric-soft/60 lg:min-h-[560px]"
                  >
                    {cats[0].imageUrl && (
                      <div className="absolute inset-0 transition duration-700 group-hover:scale-[1.04]">
                        <ParallaxImage
                          src={cats[0].imageUrl}
                          alt={cats[0].name}
                          distance={10}
                          className="relative h-full w-full"
                        />
                      </div>
                    )}
                    <div aria-hidden="true" className="absolute inset-0 z-[1] bg-gradient-to-t from-navy-deep via-navy-deep/45 to-navy-deep/5" />
                    <span className="v2-chip absolute left-5 top-5 z-[2] bg-white/95 text-navy">
                      01 · Especialidad
                    </span>
                    <div className="relative z-[2] p-6 sm:p-7">
                      <h3 className="v2-card-title max-w-sm text-white">{cats[0].name}</h3>
                      <p className="mt-3 line-clamp-2 max-w-md text-sm leading-relaxed text-white/70">
                        {cats[0].description ?? 'Tratamientos especializados para tu recuperación.'}
                      </p>
                      <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-white">
                        <span className="grid h-9 w-9 place-items-center rounded-full bg-electric text-white transition group-hover:bg-white group-hover:text-navy">
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </span>
                        Ver servicios
                      </span>
                    </div>
                  </Link>
                </Reveal>

                {/* Tarjeta destacada ancha */}
                {cats[1] && (
                  <Reveal delay={0.12} variant="tilt" className="lg:col-span-7">
                    <Link
                      to={`/servicios?categoria=${cats[1].id}`}
                      onMouseMove={handleSpotlightMove}
                      className="v2-spotlight group relative flex min-h-[270px] flex-col justify-between overflow-hidden rounded-[1.9rem] bg-navy-soft p-6 ring-1 ring-white/10 transition duration-300 hover:-translate-y-1.5 hover:ring-electric-soft/60 sm:p-7"
                    >
                      {cats[1].imageUrl && (
                        <div className="absolute inset-0 transition duration-700 group-hover:scale-[1.04]">
                          <ParallaxImage
                            src={cats[1].imageUrl}
                            alt={cats[1].name}
                            distance={10}
                            className="relative h-full w-full"
                          />
                        </div>
                      )}
                      <div aria-hidden="true" className="absolute inset-0 z-[1] bg-gradient-to-r from-navy-deep via-navy-deep/80 to-navy-deep/25" />
                      <div className="relative z-[2] flex items-center justify-between gap-3">
                        <span className="v2-chip bg-electric text-white">Tratamiento destacado</span>
                        <span className="v2-chip border border-white/20 bg-white/10 text-white">
                          02
                        </span>
                      </div>
                      <div className="relative z-[2] mt-10 max-w-md">
                        <h3 className="v2-card-title text-white">{cats[1].name}</h3>
                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-white/70">
                          {cats[1].description ?? 'Terapias personalizadas según tu etapa de recuperación.'}
                        </p>
                        <span className="v2-btn v2-btn-white v2-btn-sm mt-5">
                          Ver servicios
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                )}

                {/* Dos tarjetas inferiores */}
                <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
                  {cats.slice(2, 4).map((category, index) => (
                    <Reveal key={category.id} delay={0.2 + index * 0.12} variant="tilt" className="h-full">
                      <Link
                        to={`/servicios?categoria=${category.id}`}
                        onMouseMove={handleSpotlightMove}
                        className="v2-spotlight group relative flex h-full min-h-[250px] flex-col justify-end overflow-hidden rounded-[2rem] bg-navy-soft p-6 ring-1 ring-white/10 transition duration-300 hover:-translate-y-1.5 hover:ring-electric-soft/60"
                      >
                        {category.imageUrl && (
                          <div className="absolute inset-0 transition duration-700 group-hover:scale-[1.05]">
                            <ParallaxImage
                              src={category.imageUrl}
                              alt={category.name}
                              distance={10}
                              className="relative h-full w-full"
                            />
                          </div>
                        )}
                        <div aria-hidden="true" className="absolute inset-0 z-[1] bg-gradient-to-t from-navy-deep via-navy-deep/45 to-navy-deep/5" />
                        <span className="v2-chip absolute left-5 top-5 z-[2] bg-white/95 text-navy">
                          0{index + 3}
                        </span>
                        <div className="relative z-[2]">
                          <h3 className="text-xl font-extrabold leading-tight tracking-[-0.03em] text-white">
                            {category.name}
                          </h3>
                          <span className="mt-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-white/75">
                            Ver más
                            <ArrowUpRight className="h-3.5 w-3.5 text-electric-soft transition group-hover:text-white" aria-hidden="true" />
                          </span>
                        </div>
                      </Link>
                    </Reveal>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* ================= PROCESO + BANDA AZUL ================= */}
      <section className="bg-mist py-24 text-ink lg:py-32">
        <div className="v2-container">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <Reveal variant="tilt" className="lg:col-span-6">
              <div
                className="v2-spotlight group relative overflow-hidden rounded-[2.2rem] bg-navy ring-1 ring-transparent transition duration-300 hover:ring-electric/30"
                onMouseMove={handleSpotlightMove}
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden sm:aspect-[5/5]">
                  <ParallaxImage
                    src="/images/nosotros/docnos.webp"
                    alt="Especialista de FisioMarca durante una sesión de terapia"
                    distance={10}
                    className="relative h-full w-full"
                  />
                </div>
                <div aria-hidden="true" className="absolute inset-0 z-[1] bg-gradient-to-t from-navy-deep/75 via-transparent to-transparent" />
                <span className="v2-chip absolute left-5 top-5 z-[2] bg-white/95 text-navy">
                  Atención cercana
                </span>
                <p className="absolute bottom-6 left-6 right-6 z-[2] text-sm font-semibold leading-relaxed text-white sm:text-base">
                  Un equipo que te escucha, te explica cada paso y celebra tus avances contigo.
                </p>
              </div>
            </Reveal>

            <Reveal delay={0.08} className="lg:col-span-6">
              <span className="v2-eyebrow text-electric">
                <span className="h-1.5 w-1.5 rounded-full bg-electric" aria-hidden="true" />
                Nuestro proceso
              </span>
              <h2 className="v2-section-title mt-5">
                Un solo equipo, de principio a fin.
              </h2>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted">
                Desde la primera evaluación hasta el alta, trabajamos contigo para que cada sesión
                tenga un propósito claro.
              </p>

              <ol className="mt-8 space-y-2">
                {steps.map((step, index) => (
                  <Reveal key={step.number} variant="right" delay={index * 0.12}>
                    <li className="group flex gap-4 rounded-2xl border border-transparent px-3 py-4 transition duration-300 hover:-translate-y-1 hover:border-line hover:bg-white hover:shadow-[0_24px_50px_-30px_rgba(3,15,43,0.4)]">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-electric/10 text-xs font-extrabold text-electric transition duration-300 group-hover:bg-electric group-hover:text-white">
                        {step.number}
                      </span>
                      <div>
                        <h3 className="text-lg font-extrabold tracking-[-0.02em] text-ink">
                          {step.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.description}</p>
                      </div>
                    </li>
                  </Reveal>
                ))}
              </ol>
            </Reveal>
          </div>

          <Reveal delay={0.08} variant="scale">
            <div className="v2-blue-pattern relative mt-16 overflow-hidden rounded-[2.3rem] px-6 py-14 text-center text-white sm:px-12 lg:mt-20 lg:py-20">
              <span className="v2-chip border border-white/25 bg-white/10 text-white">
                Fisioterapia integral en Los Olivos
              </span>
              <h2 className="v2-section-title mx-auto mt-5 max-w-3xl text-white">
                Recuperamos movimiento, aliviamos el dolor y te acompañamos en cada etapa.
              </h2>
              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/80">
                Sesiones de 45 minutos, evaluación personalizada y un plan de tratamiento claro desde
                el primer día.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link to={bookTo} className="v2-btn v2-btn-white">
                  Reserva tu cita
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to="/nosotros" className="v2-btn v2-btn-outline-light">
                  Conoce el centro
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ================= CONTACTO ================= */}
      <section id="contacto" className="scroll-mt-24 bg-white py-24 text-ink lg:py-32">
        <div className="v2-container">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
            <Reveal className="lg:col-span-5">
              <span className="v2-eyebrow text-electric">
                <span className="h-1.5 w-1.5 rounded-full bg-electric" aria-hidden="true" />
                Contacto
              </span>
              <h2 className="v2-section-title mt-5">
                Conversemos sobre tu recuperación.
              </h2>
              <p className="mt-5 max-w-md text-base leading-relaxed text-muted">
                Cuéntanos qué te pasa y te orientamos para elegir el servicio que mejor se adapte a
                tu caso. Te respondemos en horario de atención.
              </p>

              <div className="mt-9 grid gap-5 sm:grid-cols-2">
                <a href={CLINIC.phoneHref} className="group flex items-start gap-3.5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-electric/10 text-electric transition group-hover:bg-electric group-hover:text-white">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-xs font-bold uppercase tracking-[0.12em] text-muted">
                      Teléfono
                    </span>
                    <span className="mt-0.5 block font-bold text-ink">{CLINIC.phoneDisplay}</span>
                  </span>
                </a>

                <a
                  href={whatsAppUrl('Hola FisioMarca, quiero información sobre sus servicios.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start gap-3.5"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-electric/10 text-electric transition group-hover:bg-electric group-hover:text-white">
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-xs font-bold uppercase tracking-[0.12em] text-muted">
                      WhatsApp
                    </span>
                    <span className="mt-0.5 block font-bold text-ink">{CLINIC.whatsappDisplay}</span>
                  </span>
                </a>

                <div className="flex items-start gap-3.5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-electric/10 text-electric">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-xs font-bold uppercase tracking-[0.12em] text-muted">
                      Ubicación
                    </span>
                    <span className="mt-0.5 block font-bold text-ink">{CLINIC.address}</span>
                  </span>
                </div>

                <div className="flex items-start gap-3.5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-electric/10 text-electric">
                    <Clock3 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-xs font-bold uppercase tracking-[0.12em] text-muted">
                      Horario
                    </span>
                    <span className="mt-0.5 block text-sm font-bold leading-snug text-ink">
                      {CLINIC.schedule}
                    </span>
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.08} variant="tilt" className="lg:col-span-7">
              <form
                onSubmit={handleContactSubmit}
                noValidate
                onMouseMove={handleSpotlightMove}
                className="v2-spotlight v2-spotlight-light rounded-[2.2rem] bg-mist p-6 sm:p-8 lg:p-10"
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="v2-label">
                      Nombre completo *
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      className="v2-input"
                      placeholder="Ej.: Ana Pérez"
                      value={contact.name}
                      onChange={(event) => setContact((previous) => ({ ...previous, name: event.target.value }))}
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-phone" className="v2-label">
                      Teléfono *
                    </label>
                    <input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      className="v2-input"
                      placeholder="Ej.: 999 888 777"
                      value={contact.phone}
                      onChange={(event) => setContact((previous) => ({ ...previous, phone: event.target.value }))}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="contact-service" className="v2-label">
                      Servicio de interés
                    </label>
                    <select
                      id="contact-service"
                      name="service"
                      className="v2-input"
                      value={contact.service}
                      onChange={(event) => setContact((previous) => ({ ...previous, service: event.target.value }))}
                    >
                      <option value="">Selecciona un servicio</option>
                      {services.data?.map((service) => (
                        <option key={service.id} value={service.name}>
                          {service.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="contact-message" className="v2-label">
                      Cuéntanos brevemente tu caso
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={4}
                      className="v2-input resize-none"
                      placeholder="Ej.: Tengo dolor lumbar desde hace unas semanas…"
                      value={contact.message}
                      onChange={(event) => setContact((previous) => ({ ...previous, message: event.target.value }))}
                    />
                  </div>
                </div>

                {contactError && (
                  <p role="alert" className="v2-alert v2-alert-danger mt-5">
                    {contactError}
                  </p>
                )}
                {contactSent && (
                  <p role="status" className="v2-alert v2-alert-success mt-5">
                    Se abrió WhatsApp con tu mensaje listo para enviar. Si no se abrió, escríbenos al{' '}
                    {CLINIC.whatsappDisplay}.
                  </p>
                )}

                <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <button type="submit" className="v2-btn v2-btn-blue w-full sm:w-auto">
                    Enviar por WhatsApp
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <p className="text-xs leading-relaxed text-muted">
                    Se abrirá WhatsApp con tu mensaje listo para enviar. No guardamos tus datos en
                    esta web.
                  </p>
                </div>
              </form>
            </Reveal>
          </div>

          <Reveal delay={0.05} variant="scale">
            <div className="mt-12 overflow-hidden rounded-[2.2rem] border border-line bg-mist">
              <iframe
                title="Ubicación de FisioMarca en Los Olivos, Lima"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                src="https://www.google.com/maps?q=Los%20Olivos%20Lima%20Peru&z=14&output=embed"
                className="v2-map-frame"
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Botón flotante de WhatsApp, como el chat del video */}
      <a
        href={whatsAppUrl('Hola FisioMarca, quiero información sobre sus servicios.')}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Escribir a FisioMarca por WhatsApp"
        className="fixed bottom-5 right-5 z-40 grid h-12 w-12 place-items-center rounded-full bg-electric text-white shadow-[0_18px_40px_-12px_rgba(31,91,255,0.8)] transition hover:-translate-y-0.5 hover:bg-electric-dark"
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
      </a>
    </div>
  )
}
