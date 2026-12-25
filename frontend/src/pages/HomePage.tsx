import {
  ArrowRight,
  CalendarCheck,
  Clock3,
  HeartHandshake,
  HeartPulse,
  MapPin,
  MessageCircle,
  Quote,
  Sparkles,
  Stethoscope,
  Timer,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { ServiceCard } from '../components/catalog/ServiceCard'
import { ServiceCardSkeleton } from '../components/catalog/ServiceCardSkeleton'
import { CtaBand } from '../components/ui/CtaBand'
import { ErrorState } from '../components/ui/ErrorState'
import { Reveal } from '../components/ui/Reveal'
import { SectionHeading } from '../components/ui/SectionHeading'
import { getCategories, getServices } from '../lib/api'
import { CLINIC, whatsAppUrl, WHATSAPP_GENERAL_MESSAGE } from '../lib/constants'
import { useApi } from '../lib/useApi'

const features = [
  {
    icon: Stethoscope,
    title: 'Evaluación personalizada',
    description:
      'Analizamos tu caso de forma integral para definir un plan de tratamiento adaptado a ti.',
    accent: 'bg-primary/10 text-primary',
  },
  {
    icon: Timer,
    title: 'Sesiones de 45 minutos',
    description:
      'Cada cita está pensada para dedicarte el tiempo necesario, con una agenda ordenada y sin prisas.',
    accent: 'bg-teal/15 text-teal',
  },
  {
    icon: HeartHandshake,
    title: 'Acompañamiento cercano',
    description:
      'Combinamos tratamientos basados en evidencia con un trato humano, cálido y profesional.',
    accent: 'bg-coral/15 text-coral',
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

export function HomePage() {
  const services = useApi((signal) => getServices({}, signal), [])
  const categories = useApi((signal) => getCategories(signal), [])

  const featuredServices = services.data?.slice(0, 6) ?? []

  return (
    <>
      {/* Portada */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-32 top-10 h-72 w-72 rounded-full bg-teal/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-coral/10 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:pb-24 lg:pt-16">
          <div className="lg:col-span-7">
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-primary shadow-sm ring-1 ring-primary/10 sm:text-sm">
                <Sparkles className="h-4 w-4 text-teal" aria-hidden="true" />
                Centro de fisioterapia integral
              </span>

              <h1 className="mt-6 text-4xl font-extrabold leading-[1.06] tracking-tight text-ink sm:text-5xl xl:text-6xl">
                Recupera tu movimiento,{' '}
                <span className="text-primary">vuelve a sentirte bien</span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-ink/70 sm:text-lg">
                Fisioterapia y rehabilitación personalizada en Los Olivos, Lima. Evaluamos tu caso,
                diseñamos tu tratamiento y te acompañamos en cada etapa de tu recuperación.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/servicios"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition hover:-translate-y-0.5 hover:bg-primary-dark sm:text-base"
                >
                  Reservar cita
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href={whatsAppUrl(WHATSAPP_GENERAL_MESSAGE)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-ink/10 bg-white px-6 py-3.5 text-sm font-semibold text-ink transition hover:-translate-y-0.5 hover:border-teal hover:text-primary sm:text-base"
                >
                  <MessageCircle className="h-4 w-4 text-teal" aria-hidden="true" />
                  Escríbenos por WhatsApp
                </a>
              </div>

              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-ink/65">
                <li className="inline-flex items-center gap-2">
                  <Clock3 className="h-4 w-4 text-teal" aria-hidden="true" />
                  {CLINIC.schedule}
                </li>
                <li className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-coral" aria-hidden="true" />
                  {CLINIC.address}
                </li>
              </ul>
            </Reveal>
          </div>

          <div className="lg:col-span-5">
            <Reveal delay={0.1}>
              <div className="relative mx-auto max-w-md lg:max-w-none">
                <div
                  aria-hidden="true"
                  className="absolute -inset-3 -z-10 rounded-[2.5rem] bg-gradient-to-br from-teal/20 via-transparent to-coral/15"
                />
                <div className="overflow-hidden rounded-[2rem] bg-white shadow-2xl shadow-ink/15">
                  <img
                    src="/images/home/baner.webp"
                    alt="Terapeuta de FisioMarca realizando un masaje terapéutico a un paciente"
                    width={1536}
                    height={1024}
                    fetchPriority="high"
                    className="aspect-[4/3] w-full object-cover object-left lg:aspect-[4/5]"
                  />
                </div>

                <div className="absolute bottom-4 left-4 right-4 flex items-center gap-3 rounded-2xl bg-white/95 px-4 py-3 shadow-lg shadow-ink/10 backdrop-blur sm:right-auto">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal/15 text-primary">
                    <Timer className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-ink">
                      Sesiones de 45 minutos
                    </span>
                    <span className="block text-xs text-ink/60">Agenda de lunes a viernes</span>
                  </span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Beneficios */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3 lg:gap-5">
          {features.map((feature, index) => (
            <Reveal key={feature.title} delay={index * 0.06} className="h-full">
              <article className="flex h-full items-start gap-4 rounded-3xl border border-ink/5 bg-white p-6 shadow-sm shadow-ink/5">
                <span
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${feature.accent}`}
                >
                  <feature.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-base font-bold tracking-tight text-ink">{feature.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink/65">
                    {feature.description}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Servicios destacados */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <Reveal>
          <SectionHeading
            eyebrow="Catálogo"
            title="Servicios para tu recuperación"
            description="Tratamientos de fisioterapia, rehabilitación y terapias manuales diseñados para aliviar el dolor y recuperar tu bienestar."
            action={
              <Link
                to="/servicios"
                className="inline-flex items-center gap-2 text-sm font-semibold text-primary transition hover:text-primary-dark"
              >
                Ver todos los servicios
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
        </Reveal>

        <div className="mt-10">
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

      {/* Categorías */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-ink px-6 py-14 sm:px-10 lg:px-14 lg:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-teal/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-primary/40 blur-3xl"
          />

          <div className="relative">
            <Reveal>
              <SectionHeading
                dark
                eyebrow="Especialidades"
                title="Explora por categoría"
                description="Encuentra el tratamiento que necesitas según tu etapa de recuperación."
                action={
                  <Link
                    to="/servicios"
                    className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-teal hover:text-teal"
                  >
                    Ver catálogo completo
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                }
              />
            </Reveal>

            <div className="mt-10">
              {categories.loading && !categories.data ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 5 }, (_, index) => (
                    <div
                      key={index}
                      aria-hidden="true"
                      className="h-64 animate-pulse rounded-2xl border border-white/10 bg-white/5"
                    />
                  ))}
                </div>
              ) : categories.error ? (
                <ErrorState message={categories.error} onRetry={categories.reload} />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {categories.data?.map((category, index) => (
                    <Reveal key={category.id} delay={index * 0.05} className="h-full">
                      <Link
                        to={`/servicios?categoria=${category.id}`}
                        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/5 transition hover:border-teal/60 hover:bg-white/10"
                      >
                        {category.imageUrl && (
                          <div className="overflow-hidden">
                            <img
                              src={category.imageUrl}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              className="h-36 w-full object-cover transition duration-500 group-hover:scale-105"
                            />
                          </div>
                        )}
                        <div className="flex flex-1 flex-col p-5">
                          <h3 className="text-base font-bold text-white">{category.name}</h3>
                          {category.description && (
                            <p className="mt-2 text-sm leading-relaxed text-white/60">
                              {category.description}
                            </p>
                          )}
                          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal">
                            Ver servicios
                            <ArrowRight
                              className="h-4 w-4 transition group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </span>
                        </div>
                      </Link>
                    </Reveal>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <Reveal>
          <SectionHeading
            align="center"
            eyebrow="Cómo funciona"
            title="Tu recuperación en tres pasos"
            description="Un proceso claro y acompañado desde el primer contacto."
          />
        </Reveal>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <Reveal key={step.number} delay={index * 0.08} className="h-full">
              <article className="h-full rounded-3xl border border-ink/5 bg-white p-7 shadow-sm shadow-ink/5">
                <div className="flex items-center justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <step.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-3xl font-extrabold tracking-tight text-ink/10">
                    {step.number}
                  </span>
                </div>
                <h3 className="mt-6 text-lg font-bold tracking-tight text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/65">{step.description}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Historias */}
      <section className="bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow="Testimonios"
              title="Historias de recuperación y bienestar"
              description="Personas que confiaron en FisioMarca para volver a moverse y sentirse mejor."
            />
          </Reveal>

          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {stories.map((story, index) => (
              <Reveal key={story.name} delay={index * 0.05} className="h-full">
                <figure className="flex h-full flex-col rounded-3xl border border-ink/5 bg-mist p-6">
                  <Quote className="h-6 w-6 text-teal" aria-hidden="true" />
                  <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-ink/75">
                    “{story.text}”
                  </blockquote>
                  <figcaption className="mt-6 flex items-center gap-3 border-t border-ink/5 pt-4">
                    <img
                      src={story.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-11 w-11 rounded-full object-cover"
                    />
                    <span className="text-sm font-bold text-ink">{story.name}</span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  )
}
