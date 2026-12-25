import {
  ArrowRight,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock3,
  HeartHandshake,
  HeartPulse,
  MessageCircle,
  Stethoscope,
  Timer,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ServiceCard } from '../components/catalog/ServiceCard'
import { ServiceCardSkeleton } from '../components/catalog/ServiceCardSkeleton'
import { ButtonIcon } from '../components/ui/Button'
import { CtaBand } from '../components/ui/CtaBand'
import { ErrorState } from '../components/ui/ErrorState'
import { Reveal } from '../components/ui/Reveal'
import { SectionHeading } from '../components/ui/SectionHeading'
import { getCategories, getServices } from '../lib/api'
import { whatsAppUrl, WHATSAPP_GENERAL_MESSAGE } from '../lib/constants'
import { useApi } from '../lib/useApi'

/** Beneficios en tarjetas claras; la sesión de 45 minutos tiene su propia tarjeta destacada. */
const features = [
  {
    icon: Stethoscope,
    title: 'Evaluación personalizada',
    description:
      'Analizamos tu caso de forma integral para definir un plan de tratamiento adaptado a ti.',
    iconWrap: 'bg-aqua text-ink shadow-[3px_3px_0_0_#07131c]',
    line: 'bg-aqua',
  },
  {
    icon: HeartHandshake,
    title: 'Acompañamiento cercano',
    description:
      'Combinamos tratamientos basados en evidencia con un trato humano, cálido y profesional.',
    iconWrap: 'bg-aqua text-ink shadow-[3px_3px_0_0_#07131c]',
    line: 'bg-aqua',
  },
]

const steps = [
  {
    number: '01',
    icon: CalendarCheck,
    title: 'Elige tu servicio',
    description:
      'Revisa el catálogo, conoce los precios y filtra por categoría, texto o precio máximo.',
  },
  {
    number: '02',
    icon: Clock3,
    title: 'Reserva tu horario',
    description:
      'Agenda de lunes a viernes, de 7:00 a.m. a 7:00 p.m., en sesiones de 45 minutos.',
  },
  {
    number: '03',
    icon: HeartPulse,
    title: 'Empieza tu recuperación',
    description:
      'Recibe una evaluación personalizada y un tratamiento adaptado a tus necesidades.',
  },
]

const stories = [
  {
    name: 'Marisol O.',
    image: '/images/stories/historia1.webp',
    text: 'Llegué con dolor lumbar constante. Con el tratamiento personalizado en Temple, volví a caminar sin molestias y retomé mis actividades.',
  },
  {
    name: 'Víctor P.',
    image: '/images/stories/historia2.webp',
    text: 'Después de mi lesión de rodilla, pensé que no volvería al deporte. Hoy ya entreno con seguridad gracias al acompañamiento del equipo.',
  },
  {
    name: 'Jenny R.',
    image: '/images/stories/historia3.webp',
    text: 'La atención fue humana y profesional. Mejoré mi movilidad cervical y reduje el dolor en pocas semanas.',
  },
  {
    name: 'Carlos M.',
    image: '/images/stories/historia4.webp',
    text: 'En postoperatorio me ayudaron a recuperar fuerza y confianza para volver a mi rutina.',
  },
  {
    name: 'Lucía A.',
    image: '/images/stories/historia5.webp',
    text: 'Con las sesiones de descarga muscular mejoré el descanso y bajó mi tensión en espalda.',
  },
  {
    name: 'Renato C.',
    image: '/images/stories/historia6.webp',
    text: 'Excelente evaluación y seguimiento. Sentí avances reales desde las primeras sesiones.',
  },
]

const marqueeItems = [
  'Fisioterapia deportiva',
  'Rehabilitación postquirúrgica',
  'Terapia manual',
  'Recuperación muscular',
  'Movilidad y equilibrio',
  'Bienestar integral',
]

export function HomePage() {
  const services = useApi((signal) => getServices({}, signal), [])
  const categories = useApi((signal) => getCategories(signal), [])
  const reduceMotion = useReducedMotion()
  const carouselRef = useRef<HTMLDivElement>(null)

  const featuredServices = services.data?.slice(0, 6) ?? []
  const serviceCount = services.data?.length ?? 14
  const categoryCount = categories.data?.length ?? 5

  const scrollStories = (direction: number) => {
    const track = carouselRef.current
    if (!track) return
    const firstCard = track.firstElementChild as HTMLElement | null
    const distance = firstCard ? firstCard.offsetWidth + 20 : track.clientWidth * 0.8
    track.scrollBy({ left: direction * distance, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  return (
    <>
      {/* Portada */}
      <section className="relative isolate overflow-hidden bg-ink text-paper">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="bg-grid-dark absolute inset-0" />
          <div className="absolute -left-20 bottom-0 h-56 w-56 bg-aqua/[0.06]" />
          <div className="absolute right-10 top-24 h-32 w-32 border border-aqua/25" />
          <div className="absolute right-28 top-32 hidden h-12 w-12 bg-aqua/80 lg:block" />
        </div>

        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-4 pb-36 pt-32 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:pb-44 lg:pt-40">
          <div className="lg:col-span-7">
            <Reveal>
              <span className="inline-flex items-center gap-2.5 rounded-[2px] border border-paper/20 px-3.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.13em] text-paper/85">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-pulse-dot rounded-full bg-aqua" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-aqua" />
                </span>
                Centro de fisioterapia integral · Los Olivos
              </span>
            </Reveal>

            <Reveal delay={0.06}>
              <h1 className="mt-7 font-display text-[2.9rem] font-extrabold uppercase leading-[0.86] tracking-[-0.055em] text-paper [font-stretch:82%] sm:text-6xl lg:text-7xl xl:text-[5.6rem]">
                Recupera tu{' '}
                <span className="block">movimiento,</span>
                <span className="mt-2 block text-[0.8em] leading-[0.95]">
                  <span className="inline-block bg-aqua px-2 pb-1.5 pt-0.5 text-ink">
                    vuelve a sentirte
                  </span>{' '}
                  <span className="inline-block bg-aqua px-2 pb-1.5 pt-0.5 text-ink">bien</span>
                </span>
              </h1>
            </Reveal>

            <Reveal delay={0.12}>
              <p className="mt-7 max-w-xl text-[15px] leading-[1.7] text-paper/65 sm:text-base">
                Fisioterapia y rehabilitación personalizada en Los Olivos, Lima. Evaluamos tu caso,
                diseñamos tu tratamiento y te acompañamos en cada etapa de tu recuperación.
              </p>
            </Reveal>

            <Reveal delay={0.18}>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link to="/servicios" className="btn btn-primary btn-lg w-full sm:w-auto">
                  Reservar cita
                  <ButtonIcon>
                    <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                  </ButtonIcon>
                </Link>
                <a
                  href={whatsAppUrl(WHATSAPP_GENERAL_MESSAGE)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-on-dark btn-lg w-full sm:w-auto"
                >
                  <ButtonIcon>
                    <MessageCircle className="h-4 w-4" />
                  </ButtonIcon>
                  Escríbenos por WhatsApp
                </a>
              </div>
            </Reveal>

            <Reveal delay={0.24}>
              <dl className="mt-11 grid max-w-lg grid-cols-3 gap-6 border-t border-paper/15 pt-7">
                <div>
                  <dt className="font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-paper/50">
                    Sesión
                  </dt>
                  <dd className="mt-1.5 font-display text-3xl font-extrabold tracking-[-0.03em] text-paper sm:text-4xl">
                    45{' '}
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-aqua">
                      min
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-paper/50">
                    Especialidades
                  </dt>
                  <dd className="mt-1.5 font-display text-3xl font-extrabold tracking-[-0.03em] text-paper sm:text-4xl">
                    {categoryCount}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-paper/50">
                    Tratamientos
                  </dt>
                  <dd className="mt-1.5 font-display text-3xl font-extrabold tracking-[-0.03em] text-paper sm:text-4xl">
                    {serviceCount}
                  </dd>
                </div>
              </dl>
            </Reveal>
          </div>

          <div className="lg:col-span-5">
            <Reveal delay={0.15}>
              <div className="relative mx-auto mb-6 mt-4 w-full max-w-sm sm:max-w-md lg:mb-0 lg:mt-0 lg:max-w-none">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 translate-x-3 translate-y-3 bg-aqua sm:translate-x-4 sm:translate-y-4"
                />

                <div className="relative overflow-hidden rounded-[3px] border border-paper/15 bg-ink p-1.5">
                  <img
                    src="/images/home/baner.webp"
                    alt="Terapeuta de Temple realizando un masaje terapéutico a un paciente"
                    width={1536}
                    height={1024}
                    fetchPriority="high"
                    className="aspect-[4/5] w-full rounded-[2px] object-cover object-left grayscale contrast-[1.05]"
                  />
                  <p className="absolute bottom-5 left-5 right-5 rounded-[2px] border border-paper/15 bg-ink px-4 py-2.5 text-center font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-paper">
                    Evaluación · Terapia · Seguimiento
                  </p>
                </div>

                <motion.div
                  className="absolute -left-3 top-8 flex items-center gap-3 rounded-[2px] border border-paper/20 bg-ink px-3.5 py-3 shadow-[4px_4px_0_0_#5eead4] sm:-left-8"
                  animate={reduceMotion ? undefined : { y: [0, -9, 0] }}
                  transition={
                    reduceMotion
                      ? undefined
                      : { duration: 5.5, repeat: Infinity, ease: 'easeInOut' }
                  }
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[2px] bg-aqua text-ink">
                    <Timer className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-paper">
                      Sesiones de 45 minutos
                    </span>
                    <span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.08em] text-paper/60">
                      Agenda de lunes a viernes
                    </span>
                  </span>
                </motion.div>

                <motion.div
                  className="absolute -bottom-7 right-2 flex max-w-[16rem] items-center gap-3 rounded-[2px] border border-paper/20 bg-ink px-3.5 py-3 shadow-[4px_4px_0_0_#5eead4] sm:-right-6"
                  animate={reduceMotion ? undefined : { y: [0, 8, 0] }}
                  transition={
                    reduceMotion
                      ? undefined
                      : { duration: 6.5, repeat: Infinity, ease: 'easeInOut' }
                  }
                >
                  <img
                    src="/images/stories/historia1.webp"
                    alt=""
                    width={44}
                    height={44}
                    className="h-11 w-11 shrink-0 rounded-[2px] object-cover grayscale ring-1 ring-aqua"
                  />
                  <span>
                    <span className="block text-xs font-bold text-paper">Marisol O.</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-paper/65">
                      “Volví a caminar sin molestias.”
                    </span>
                  </span>
                </motion.div>

                {/* Sello giratorio (decorativo). */}
                <div
                  aria-hidden="true"
                  className="absolute -right-3 -top-7 hidden h-24 w-24 border border-paper/20 bg-ink sm:block lg:-right-7 lg:h-28 lg:w-28"
                >
                  <div className="relative grid h-full w-full place-items-center">
                    <div className="absolute inset-0 animate-turn">
                      <svg viewBox="0 0 100 100" className="h-full w-full">
                        <defs>
                          <path
                            id="hero-badge-path"
                            d="M 50,50 m -36,0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0"
                          />
                        </defs>
                        <text
                          className="fill-paper/70 font-mono text-[6.6px] font-semibold uppercase"
                          style={{ letterSpacing: '0.08em' }}
                        >
                          <textPath href="#hero-badge-path">
                            Temple · Fisioterapia · Rehabilitación ·
                          </textPath>
                        </text>
                      </svg>
                    </div>
                    <span className="grid h-10 w-10 place-items-center rounded-[2px] bg-aqua text-ink">
                      <HeartPulse className="h-5 w-5" />
                    </span>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Beneficios: grilla bento que se superpone al cierre del hero */}
      <section aria-label="Por qué elegir Temple" className="relative z-10 mx-auto -mt-20 max-w-7xl px-4 sm:px-6 lg:-mt-24 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-12">
          <Reveal className="h-full lg:col-span-5">
            <article className="group relative flex h-full min-h-[16rem] flex-col justify-between overflow-hidden rounded-[3px] border border-aqua/35 bg-ink p-7 text-paper shadow-[6px_6px_0_0_#5eead4] sm:p-8">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-3 -top-6 select-none font-display text-[10rem] font-extrabold uppercase leading-none text-paper/[0.06] [font-stretch:82%]"
              >
                45
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-14 -right-14 h-44 w-44 border border-aqua/20 transition-transform duration-700 group-hover:scale-105"
              />
              <span className="relative grid h-12 w-12 place-items-center rounded-[2px] border border-aqua/30 bg-aqua/10 text-aqua">
                <Timer className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="relative mt-10">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-aqua">
                  Sesiones de 45 minutos
                </p>
                <h2 className="mt-2.5 font-display text-2xl font-extrabold uppercase leading-[0.95] tracking-[-0.03em] [font-stretch:88%] sm:text-3xl">
                  Tiempo real para dedicarte lo que necesitas
                </h2>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-paper/70">
                  Cada cita está pensada para escucharte y tratarte sin prisas, con una agenda
                  ordenada y horarios claros.
                </p>
              </div>
            </article>
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {features.map((feature, index) => (
              <Reveal key={feature.title} delay={0.08 + index * 0.06} className="h-full">
                <article className="group relative flex h-full flex-col overflow-hidden rounded-[3px] border border-ink/15 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-ink/50 sm:p-8">
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-8 top-0 h-[3px] ${feature.line} opacity-0 transition duration-300 group-hover:opacity-100`}
                  />
                  <span
                    className={`grid h-12 w-12 place-items-center rounded-[2px] ${feature.iconWrap} transition duration-300 group-hover:-rotate-3`}
                  >
                    <feature.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h2 className="mt-6 font-display text-xl font-extrabold uppercase leading-[0.98] tracking-[-0.025em] text-ink [font-stretch:92%] sm:text-2xl">
                    {feature.title}
                  </h2>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-ink/65">
                    {feature.description}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Cinta de especialidades */}
      <div
        aria-hidden="true"
        className="marquee relative mt-16 overflow-hidden border-y border-ink bg-ink py-1 sm:mt-20"
      >
        <div className="flex w-max animate-marquee">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-center">
              {marqueeItems.map((item) => (
                <span
                  key={item}
                  className="flex items-center gap-7 px-7 py-4 font-display text-xl font-extrabold uppercase tracking-[-0.01em] text-paper [font-stretch:88%] sm:text-2xl"
                >
                  {item}
                  <span className="inline-block h-2.5 w-2.5 shrink-0 bg-aqua" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Servicios destacados */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <Reveal>
          <SectionHeading
            eyebrow="Catálogo"
            title={
              <>
                Servicios para{' '}
                <em className="not-italic bg-aqua px-1.5 text-ink">tu recuperación</em>
              </>
            }
            description="Tratamientos de fisioterapia, rehabilitación y terapias manuales diseñados para aliviar el dolor y recuperar tu bienestar."
            action={
              <Link
                to="/servicios"
                className="group inline-flex items-center gap-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink transition hover:text-ink"
              >
                <span className="grid h-9 w-9 place-items-center rounded-[2px] bg-ink text-aqua transition duration-300 group-hover:bg-aqua group-hover:text-ink">
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
                Ver todos los servicios
              </Link>
            }
          />
        </Reveal>

        <div className="mt-12">
          {services.loading && !services.data ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <ServiceCardSkeleton key={index} />
              ))}
            </div>
          ) : services.error ? (
            <ErrorState message={services.error} onRetry={services.reload} />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredServices.map((service, index) => (
                <Reveal key={service.id} delay={index * 0.05} className="h-full">
                  <ServiceCard service={service} />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Categorías: banda oscura con grilla bento */}
      <section className="relative isolate overflow-hidden bg-ink py-20 text-paper lg:py-28">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="bg-grid-dark absolute inset-0" />
          <div className="absolute -right-10 -top-10 h-40 w-40 bg-aqua/[0.06]" />
          <div className="absolute -bottom-16 -left-10 h-56 w-56 border border-aqua/20" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              dark
              eyebrow="Especialidades"
              title={
                <>
                  Explora por{' '}
                  <em className="not-italic text-aqua">categoría</em>
                </>
              }
              description="Encuentra el tratamiento que necesitas según tu etapa de recuperación."
              action={
                <Link to="/servicios" className="btn btn-on-dark btn-sm">
                  Ver catálogo completo
                  <ButtonIcon>
                    <ArrowRight className="h-4 w-4" />
                  </ButtonIcon>
                </Link>
              }
            />
          </Reveal>

          <div className="mt-12">
            {categories.loading && !categories.data ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:auto-rows-[13.5rem] lg:grid-cols-4">
                {Array.from({ length: 5 }, (_, index) => (
                  <div
                    key={index}
                    aria-hidden="true"
                    className={`animate-pulse rounded-[3px] border border-paper/10 bg-paper/[0.04] ${
                      index === 0
                        ? 'min-h-[20rem] sm:col-span-2 sm:min-h-[18rem] lg:col-span-2 lg:row-span-2'
                        : 'min-h-[13.5rem]'
                    }`}
                  />
                ))}
              </div>
            ) : categories.error ? (
              <ErrorState message={categories.error} onRetry={categories.reload} />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:auto-rows-[13.5rem] lg:grid-cols-4">
                {categories.data?.map((category, index) => (
                  <Reveal
                    key={category.id}
                    delay={index * 0.05}
                    className={`h-full ${
                      index === 0 ? 'sm:col-span-2 lg:col-span-2 lg:row-span-2' : ''
                    }`}
                  >
                    <Link
                      to={`/servicios?categoria=${category.id}`}
                      className={`group relative flex h-full flex-col justify-end overflow-hidden rounded-[3px] border border-paper/15 bg-ink p-2.5 transition duration-300 hover:-translate-y-1 hover:border-aqua ${
                        index === 0 ? 'min-h-[20rem] sm:min-h-[18rem]' : 'min-h-[13.5rem]'
                      }`}
                    >
                      {category.imageUrl && (
                        <img
                          src={category.imageUrl}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="absolute inset-0 h-full w-full object-cover grayscale contrast-[1.05] transition duration-500 ease-out group-hover:scale-[1.04] group-hover:grayscale-0"
                        />
                      )}
                      <span className="absolute left-4 top-4 rounded-[2px] border border-paper/20 bg-ink px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-aqua">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <div
                        className={`relative rounded-[2px] border border-paper/15 bg-ink ${
                          index === 0 ? 'p-5 sm:p-7' : 'p-4 sm:p-5'
                        }`}
                      >
                        <h3
                          className={`font-display font-extrabold uppercase leading-[0.98] tracking-[-0.03em] text-paper [font-stretch:90%] ${
                            index === 0
                              ? 'text-2xl sm:text-3xl lg:text-4xl'
                              : 'text-base sm:text-lg'
                          }`}
                        >
                          {category.name}
                        </h3>
                        {category.description && (
                          <p
                            className={`mt-2 leading-relaxed text-paper/60 ${
                              index === 0
                                ? 'max-w-md text-sm sm:text-base'
                                : 'line-clamp-1 text-sm'
                            }`}
                          >
                            {category.description}
                          </p>
                        )}
                        <span className="mt-4 inline-flex items-center gap-2.5 text-sm font-bold text-paper">
                          <span
                            className={`grid place-items-center rounded-[2px] bg-aqua text-ink transition-transform duration-300 group-hover:translate-x-1 ${
                              index === 0 ? 'h-8 w-8' : 'h-7 w-7'
                            }`}
                          >
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </span>
                          Ver servicios
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <Reveal>
          <SectionHeading
            align="center"
            eyebrow="Cómo funciona"
            title={
              <>
                Tu recuperación en{' '}
                <em className="not-italic bg-aqua px-1.5 text-ink">tres pasos</em>
              </>
            }
            description="Un proceso claro y acompañado desde el primer contacto."
          />
        </Reveal>

        <div className="mt-14 grid gap-10 md:grid-cols-3 md:gap-6 lg:gap-10">
          {steps.map((step, index) => (
            <Reveal key={step.number} delay={index * 0.08} className="h-full">
              <article className="group flex h-full flex-col border-t-2 border-ink/15 pt-7 transition-colors duration-300 hover:border-ink">
                <div className="flex items-center justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-[2px] bg-ink text-aqua shadow-[3px_3px_0_0_#5eead4] transition duration-300 group-hover:-rotate-3">
                    <step.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span
                    aria-hidden="true"
                    className="select-none font-display text-5xl font-extrabold uppercase leading-none text-transparent transition-colors duration-300 [-webkit-text-stroke:1.5px_rgba(7,19,28,0.35)] [font-stretch:82%] group-hover:text-ink/5 sm:text-6xl"
                  >
                    {step.number}
                  </span>
                </div>
                <h3 className="mt-7 font-display text-xl font-extrabold uppercase leading-[0.98] tracking-[-0.025em] text-ink [font-stretch:92%] sm:text-2xl">
                  {step.title}
                </h3>
                <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-ink/65">
                  {step.description}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Historias */}
      <section className="relative overflow-hidden bg-white py-20 lg:py-28">
        <div
          aria-hidden="true"
          className="bg-grid-light pointer-events-none absolute inset-0"
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow="Testimonios"
              title={
                <>
                  Historias de{' '}
                  <em className="not-italic bg-aqua px-1.5 text-ink">recuperación</em> y
                  bienestar
                </>
              }
              description="Personas que confiaron en Temple para volver a moverse y sentirse mejor."
            />
          </Reveal>

          <div
            ref={carouselRef}
            className="no-scrollbar -mx-4 mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0"
          >
            {stories.map((story, index) => (
              <Reveal
                key={story.name}
                delay={index * 0.04}
                className="w-[85%] shrink-0 snap-start sm:w-[22rem] lg:w-[calc((100%-2.5rem)/3)]"
              >
                <figure className="flex h-full flex-col rounded-[3px] border border-ink/15 bg-mist p-7 transition duration-300 hover:-translate-y-1 hover:border-ink/50 hover:bg-white">
                  <span
                    aria-hidden="true"
                    className="grid h-9 w-9 place-items-center bg-aqua font-display text-3xl font-extrabold leading-none text-ink"
                  >
                    “
                  </span>
                  <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed text-ink/75">
                    {story.text}
                  </blockquote>
                  <figcaption className="mt-6 flex items-center gap-3 border-t border-ink/10 pt-5">
                    <img
                      src={story.image}
                      alt=""
                      width={44}
                      height={44}
                      loading="lazy"
                      decoding="async"
                      className="h-11 w-11 rounded-[2px] object-cover grayscale ring-1 ring-ink/20"
                    />
                    <span>
                      <span className="block text-sm font-bold text-ink">{story.name}</span>
                      <span className="mt-0.5 block font-mono text-[9px] font-medium uppercase tracking-[0.08em] text-ink/50">
                        Historia de recuperación
                      </span>
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between gap-4">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-ink/50">
              {stories.length} historias que inspiran
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => scrollStories(-1)}
                aria-label="Ver testimonios anteriores"
                className="grid h-10 w-10 place-items-center rounded-[2px] border border-ink/25 bg-white text-ink transition hover:border-ink hover:bg-aqua"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollStories(1)}
                aria-label="Ver testimonios siguientes"
                className="grid h-10 w-10 place-items-center rounded-[2px] border border-ink bg-ink text-aqua shadow-[3px_3px_0_0_#5eead4] transition hover:-translate-y-0.5 hover:bg-aqua hover:text-ink hover:shadow-[3px_3px_0_0_#07131c]"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  )
}
