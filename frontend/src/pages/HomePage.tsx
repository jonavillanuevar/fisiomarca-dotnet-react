import {
  ArrowRight,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock3,
  HeartHandshake,
  HeartPulse,
  MessageCircle,
  Sparkles,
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
    iconWrap:
      'bg-gradient-to-br from-coral to-ember text-night shadow-[0_14px_28px_-12px_rgba(255,107,74,0.7)]',
    line: 'from-coral to-ember',
  },
  {
    icon: HeartHandshake,
    title: 'Acompañamiento cercano',
    description:
      'Combinamos tratamientos basados en evidencia con un trato humano, cálido y profesional.',
    iconWrap:
      'bg-gradient-to-br from-teal to-aqua text-night shadow-[0_14px_28px_-12px_rgba(25,179,166,0.7)]',
    line: 'from-teal to-aqua',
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
    text: 'Llegué con dolor lumbar constante. Con el tratamiento personalizado en FisioMarca, volví a caminar sin molestias y retomé mis actividades.',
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
      <section className="relative isolate overflow-hidden bg-night text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -left-40 -top-40 h-[34rem] w-[34rem] animate-aurora rounded-full bg-[radial-gradient(circle_at_center,rgba(25,179,166,0.45),transparent_65%)] blur-2xl" />
          <div className="absolute -right-32 top-10 h-[30rem] w-[30rem] animate-aurora rounded-full bg-[radial-gradient(circle_at_center,rgba(255,122,89,0.3),transparent_65%)] blur-2xl [animation-delay:-6s]" />
          <div className="absolute -bottom-56 left-1/3 h-[28rem] w-[28rem] animate-aurora rounded-full bg-[radial-gradient(circle_at_center,rgba(11,110,143,0.6),transparent_65%)] blur-2xl [animation-delay:-11s]" />
          <div className="bg-grid-fade absolute inset-0" />
        </div>

        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-4 pb-36 pt-32 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:pb-44 lg:pt-40">
          <div className="lg:col-span-7">
            <Reveal>
              <span className="inline-flex items-center gap-2.5 rounded-full border border-white/[0.12] bg-white/[0.06] px-4 py-1.5 text-xs font-semibold tracking-wide text-white/85 backdrop-blur-md sm:text-sm">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-pulse-dot rounded-full bg-aqua" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-aqua" />
                </span>
                Centro de fisioterapia integral · Los Olivos
              </span>
            </Reveal>

            <Reveal delay={0.06}>
              <h1 className="mt-7 text-[2.65rem] font-extrabold leading-[0.98] tracking-[-0.04em] text-white sm:text-6xl lg:text-7xl xl:text-[5.2rem]">
                Recupera tu{' '}
                <span className="block">movimiento,</span>
                <span className="mt-1 block font-display text-[1.1em] font-normal italic leading-[0.95] tracking-[-0.01em] text-accent-light">
                  vuelve a sentirte bien
                </span>
              </h1>
            </Reveal>

            <Reveal delay={0.12}>
              <p className="mt-7 max-w-xl text-base leading-relaxed text-white/65 sm:text-lg">
                Fisioterapia y rehabilitación personalizada en Los Olivos, Lima. Evaluamos tu caso,
                diseñamos tu tratamiento y te acompañamos en cada etapa de tu recuperación.
              </p>
            </Reveal>

            <Reveal delay={0.18}>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link to="/servicios" className="btn btn-ember btn-lg w-full sm:w-auto">
                  Reservar cita
                  <ButtonIcon>
                    <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                  </ButtonIcon>
                </Link>
                <a
                  href={whatsAppUrl(WHATSAPP_GENERAL_MESSAGE)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-glass btn-lg w-full sm:w-auto"
                >
                  <ButtonIcon>
                    <MessageCircle className="h-4 w-4" />
                  </ButtonIcon>
                  Escríbenos por WhatsApp
                </a>
              </div>
            </Reveal>

            <Reveal delay={0.24}>
              <dl className="mt-11 grid max-w-lg grid-cols-3 gap-6 border-t border-white/10 pt-7">
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/45 sm:text-[11px] sm:tracking-[0.18em]">
                    Sesión
                  </dt>
                  <dd className="mt-1.5 text-2xl font-extrabold tracking-[-0.03em] text-white sm:text-3xl">
                    45 <span className="text-base font-bold text-aqua">min</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/45 sm:text-[11px] sm:tracking-[0.18em]">
                    Especialidades
                  </dt>
                  <dd className="mt-1.5 text-2xl font-extrabold tracking-[-0.03em] text-white sm:text-3xl">
                    {categoryCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/45 sm:text-[11px] sm:tracking-[0.18em]">
                    Tratamientos
                  </dt>
                  <dd className="mt-1.5 text-2xl font-extrabold tracking-[-0.03em] text-white sm:text-3xl">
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
                  className="absolute -inset-5 -z-10 rounded-[3rem] bg-gradient-to-br from-teal/35 via-primary/20 to-coral/30 blur-2xl"
                />

                <div className="relative overflow-hidden rounded-[2.25rem] border border-white/[0.14] bg-white/[0.05] p-2 shadow-[0_45px_90px_-35px_rgba(0,0,0,0.85)] backdrop-blur-sm">
                  <img
                    src="/images/home/baner.webp"
                    alt="Terapeuta de FisioMarca realizando un masaje terapéutico a un paciente"
                    width={1536}
                    height={1024}
                    fetchPriority="high"
                    className="aspect-[4/5] w-full rounded-[1.8rem] object-cover object-left"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-2 rounded-[1.8rem] bg-gradient-to-t from-night/75 via-transparent to-transparent"
                  />
                  <p className="absolute bottom-6 left-6 right-6 text-xs font-bold uppercase tracking-[0.2em] text-white/80">
                    Evaluación · Terapia · Seguimiento
                  </p>
                </div>

                <motion.div
                  className="glass absolute -left-3 top-8 flex items-center gap-3 rounded-2xl px-3.5 py-3 sm:-left-8"
                  animate={reduceMotion ? undefined : { y: [0, -9, 0] }}
                  transition={
                    reduceMotion
                      ? undefined
                      : { duration: 5.5, repeat: Infinity, ease: 'easeInOut' }
                  }
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal to-aqua text-night">
                    <Timer className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-white">
                      Sesiones de 45 minutos
                    </span>
                    <span className="block text-xs text-white/60">Agenda de lunes a viernes</span>
                  </span>
                </motion.div>

                <motion.div
                  className="glass absolute -bottom-7 right-2 flex max-w-[16rem] items-center gap-3 rounded-2xl px-3.5 py-3 sm:-right-6"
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
                    className="h-11 w-11 shrink-0 rounded-xl object-cover ring-2 ring-aqua/60"
                  />
                  <span>
                    <span className="block text-xs font-bold text-white">Marisol O.</span>
                    <span className="block text-[11px] leading-snug text-white/65">
                      “Volví a caminar sin molestias.”
                    </span>
                  </span>
                </motion.div>

                {/* Sello circular giratorio (decorativo). */}
                <div
                  aria-hidden="true"
                  className="absolute -right-3 -top-7 hidden h-24 w-24 sm:block lg:-right-7 lg:h-28 lg:w-28"
                >
                  <div className="relative grid h-full w-full place-items-center rounded-full border border-white/10 bg-night/60 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.8)] backdrop-blur-md">
                    <div className="absolute inset-0 animate-turn">
                      <svg viewBox="0 0 100 100" className="h-full w-full">
                        <defs>
                          <path
                            id="hero-badge-path"
                            d="M 50,50 m -36,0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0"
                          />
                        </defs>
                        <text
                          className="fill-white/70 text-[7px] font-bold uppercase"
                          style={{ letterSpacing: '0.08em' }}
                        >
                          <textPath href="#hero-badge-path">
                            Fisioterapia · Rehabilitación · Bienestar ·
                          </textPath>
                        </text>
                      </svg>
                    </div>
                    <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-coral to-ember text-night shadow-lg">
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
      <section aria-label="Por qué elegir FisioMarca" className="relative z-10 mx-auto -mt-20 max-w-7xl px-4 sm:px-6 lg:-mt-24 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-12">
          <Reveal className="h-full lg:col-span-5">
            <article className="group relative flex h-full min-h-[16rem] flex-col justify-between overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#093f63] via-[#0b6e8f] to-[#0c7e96] p-7 text-white shadow-[0_30px_60px_-25px_rgba(9,63,99,0.65)] sm:p-8">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-3 -top-6 select-none font-display text-[10rem] italic leading-none text-white/10"
              >
                45
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-16 -left-10 h-48 w-48 rounded-full bg-aqua/25 blur-3xl transition-transform duration-700 group-hover:scale-125"
              />
              <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.12] text-aqua ring-1 ring-white/20">
                <Timer className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="relative mt-10">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-aqua">
                  Sesiones de 45 minutos
                </p>
                <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl">
                  Tiempo real para dedicarte lo que necesitas
                </h2>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/75">
                  Cada cita está pensada para escucharte y tratarte sin prisas, con una agenda
                  ordenada y horarios claros.
                </p>
              </div>
            </article>
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {features.map((feature, index) => (
              <Reveal key={feature.title} delay={0.08 + index * 0.06} className="h-full">
                <article className="group relative flex h-full flex-col overflow-hidden rounded-[2rem] border border-ink/[0.06] bg-white p-7 shadow-[0_20px_50px_-38px_rgba(7,24,38,0.5)] transition duration-500 hover:-translate-y-1.5 hover:shadow-[0_35px_60px_-32px_rgba(7,24,38,0.4)] sm:p-8">
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-8 top-0 h-[3px] rounded-b-full bg-gradient-to-r ${feature.line} opacity-0 transition duration-500 group-hover:opacity-100`}
                  />
                  <span
                    className={`grid h-12 w-12 place-items-center rounded-2xl ${feature.iconWrap} transition duration-500 group-hover:-rotate-6`}
                  >
                    <feature.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h2 className="mt-6 text-xl font-extrabold tracking-[-0.025em] text-ink sm:text-2xl">
                    {feature.title}
                  </h2>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-ink/60">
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
        className="marquee relative mt-16 overflow-hidden border-y border-ink/[0.07] bg-white py-4 sm:mt-20"
      >
        <div className="flex w-max animate-marquee">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-center gap-8 pr-8">
              {marqueeItems.map((item) => (
                <span
                  key={item}
                  className="flex items-center gap-8 text-sm font-bold uppercase tracking-[0.18em] text-ink/50"
                >
                  {item}
                  <Sparkles className="h-4 w-4 text-coral" />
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
                <em className="font-display font-normal italic text-primary">tu recuperación</em>
              </>
            }
            description="Tratamientos de fisioterapia, rehabilitación y terapias manuales diseñados para aliviar el dolor y recuperar tu bienestar."
            action={
              <Link
                to="/servicios"
                className="group inline-flex items-center gap-3 text-sm font-bold text-ink transition hover:text-primary"
              >
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-primary shadow-[0_8px_20px_-12px_rgba(7,24,38,0.45)] ring-1 ring-ink/10 transition duration-300 group-hover:bg-gradient-to-br group-hover:from-primary group-hover:to-ocean group-hover:text-white group-hover:ring-transparent">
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
      <section className="relative isolate overflow-hidden bg-night py-20 text-white lg:py-28">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-32 -top-32 h-[28rem] w-[28rem] animate-aurora rounded-full bg-[radial-gradient(circle_at_center,rgba(25,179,166,0.4),transparent_65%)] blur-2xl" />
          <div className="absolute -bottom-40 -left-24 h-[26rem] w-[26rem] animate-aurora rounded-full bg-[radial-gradient(circle_at_center,rgba(255,122,89,0.25),transparent_65%)] blur-2xl [animation-delay:-8s]" />
          <div className="bg-grid-fade absolute inset-0" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              dark
              eyebrow="Especialidades"
              title={
                <>
                  Explora por{' '}
                  <em className="font-display font-normal italic text-accent-light">categoría</em>
                </>
              }
              description="Encuentra el tratamiento que necesitas según tu etapa de recuperación."
              action={
                <Link to="/servicios" className="btn btn-glass btn-sm">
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
                    className={`animate-pulse rounded-[1.75rem] border border-white/10 bg-white/5 ${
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
                      className={`group relative flex h-full flex-col justify-end overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-6 transition duration-500 hover:-translate-y-1.5 hover:border-aqua/40 ${
                        index === 0 ? 'min-h-[20rem] sm:min-h-[18rem]' : 'min-h-[13.5rem]'
                      }`}
                    >
                      {category.imageUrl && (
                        <img
                          src={category.imageUrl}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="absolute inset-0 h-full w-full object-cover opacity-55 transition duration-700 ease-out group-hover:scale-105 group-hover:opacity-75"
                        />
                      )}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-night via-night/70 to-night/10"
                      />
                      <div className="relative">
                        <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-aqua">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <h3
                          className={`mt-2 font-extrabold tracking-[-0.025em] text-white ${
                            index === 0
                              ? 'text-2xl sm:text-3xl lg:text-4xl'
                              : 'text-lg sm:text-xl'
                          }`}
                        >
                          {category.name}
                        </h3>
                        {category.description && (
                          <p
                            className={`mt-2 leading-relaxed text-white/65 ${
                              index === 0
                                ? 'max-w-md text-sm sm:text-base'
                                : 'line-clamp-2 text-sm'
                            }`}
                          >
                            {category.description}
                          </p>
                        )}
                        <span className="mt-4 inline-flex items-center gap-2.5 text-sm font-bold text-white">
                          <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 ring-1 ring-white/15 backdrop-blur transition duration-300 group-hover:bg-gradient-to-br group-hover:from-coral group-hover:to-ember group-hover:text-night group-hover:ring-transparent">
                            <ArrowRight
                              className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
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
                <em className="font-display font-normal italic text-primary">tres pasos</em>
              </>
            }
            description="Un proceso claro y acompañado desde el primer contacto."
          />
        </Reveal>

        <div className="mt-14 grid gap-10 md:grid-cols-3 md:gap-6 lg:gap-10">
          {steps.map((step, index) => (
            <Reveal key={step.number} delay={index * 0.08} className="h-full">
              <article className="group flex h-full flex-col border-t-2 border-ink/10 pt-7 transition-colors duration-500 hover:border-teal">
                <div className="flex items-center justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-primary to-ocean text-white shadow-[0_12px_24px_-10px_rgba(11,110,143,0.7)] transition duration-500 group-hover:-rotate-6 group-hover:scale-105">
                    <step.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span
                    aria-hidden="true"
                    className="select-none font-display text-5xl italic leading-none text-transparent transition-colors duration-500 [-webkit-text-stroke:1.5px_rgba(11,110,143,0.45)] group-hover:text-primary/10 sm:text-6xl"
                  >
                    {step.number}
                  </span>
                </div>
                <h3 className="mt-7 text-xl font-extrabold tracking-[-0.025em] text-ink sm:text-2xl">
                  {step.title}
                </h3>
                <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-ink/60">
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
          className="bg-dots-light pointer-events-none absolute inset-0"
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow="Testimonios"
              title={
                <>
                  Historias de{' '}
                  <em className="font-display font-normal italic text-primary">recuperación</em> y
                  bienestar
                </>
              }
              description="Personas que confiaron en FisioMarca para volver a moverse y sentirse mejor."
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
                <figure className="flex h-full flex-col rounded-[1.75rem] border border-ink/[0.06] bg-mist p-7 transition duration-500 hover:-translate-y-1.5 hover:bg-white hover:shadow-[0_30px_60px_-35px_rgba(7,24,38,0.4)]">
                  <span
                    aria-hidden="true"
                    className="select-none font-display text-6xl italic leading-[0.6] text-coral"
                  >
                    “
                  </span>
                  <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed text-ink/75">
                    {story.text}
                  </blockquote>
                  <figcaption className="mt-6 flex items-center gap-3 border-t border-ink/[0.07] pt-5">
                    <img
                      src={story.image}
                      alt=""
                      width={44}
                      height={44}
                      loading="lazy"
                      decoding="async"
                      className="h-11 w-11 rounded-xl object-cover shadow-md ring-2 ring-white"
                    />
                    <span>
                      <span className="block text-sm font-bold text-ink">{story.name}</span>
                      <span className="block text-xs text-ink/50">Historia de recuperación</span>
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between gap-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-ink/40">
              {stories.length} historias que inspiran
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => scrollStories(-1)}
                aria-label="Ver testimonios anteriores"
                className="grid h-11 w-11 place-items-center rounded-2xl border border-ink/10 bg-white text-ink shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollStories(1)}
                aria-label="Ver testimonios siguientes"
                className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-primary to-ocean text-white shadow-[0_12px_24px_-10px_rgba(11,110,143,0.7)] transition hover:-translate-y-0.5"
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
