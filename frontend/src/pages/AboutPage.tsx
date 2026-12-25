import {
  CircleCheck,
  ClipboardList,
  ExternalLink,
  Eye,
  HeartHandshake,
  HeartPulse,
  MapPin,
  MessagesSquare,
  Target,
} from 'lucide-react'
import { CtaBand } from '../components/ui/CtaBand'
import { Reveal } from '../components/ui/Reveal'
import { SectionHeading } from '../components/ui/SectionHeading'
import { CLINIC } from '../lib/constants'

const pillars = [
  {
    icon: HeartHandshake,
    title: 'Valores',
    text: 'Empatía, ética, excelencia y trabajo en equipo.',
    accent: 'bg-teal/15 text-primary',
  },
  {
    icon: Eye,
    title: 'Visión',
    text: 'Ser referencia en rehabilitación física en el Perú.',
    accent: 'bg-primary/10 text-primary',
  },
  {
    icon: Target,
    title: 'Misión',
    text: 'Brindar terapias efectivas y seguras con atención cálida y profesional.',
    accent: 'bg-coral/15 text-coral',
  },
]

const approach = [
  {
    icon: ClipboardList,
    title: 'Evaluación clínica personalizada',
    text: 'Escuchamos tu caso y analizamos tus necesidades antes de proponer un plan.',
  },
  {
    icon: HeartPulse,
    title: 'Tratamientos basados en evidencia',
    text: 'Aplicamos técnicas seguras y efectivas, adaptadas a cada etapa de tu recuperación.',
  },
  {
    icon: MessagesSquare,
    title: 'Acompañamiento en cada etapa',
    text: 'Te explicamos el proceso y hacemos seguimiento para que avances con confianza.',
  },
]

const gallery = [
  {
    src: '/images/nosotros/recepcion.webp',
    alt: 'Recepción de FisioMarca',
    caption: 'Recepción',
  },
  {
    src: '/images/nosotros/espera.webp',
    alt: 'Sala de espera de FisioMarca',
    caption: 'Sala de espera',
  },
  {
    src: '/images/nosotros/camilla.webp',
    alt: 'Área de camillas de FisioMarca',
    caption: 'Área de camillas',
  },
]

const commitments = [
  'Evaluación clínica personalizada',
  'Tratamientos basados en evidencia',
  'Acompañamiento en cada etapa',
  'Atención humana y profesional',
]

export function AboutPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-ink text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-teal/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-primary/40 blur-3xl"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <Reveal>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal">Nosotros</p>
            <h1 className="mt-4 max-w-3xl text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
              Cuidamos tu movimiento, acompañamos tu recuperación
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg">
              En FisioMarca ayudamos a recuperar movilidad, aliviar el dolor y mejorar la calidad
              de vida con terapias personalizadas y atención humana.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              ¿Quiénes somos?
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Un centro especializado en fisioterapia y rehabilitación integral
            </h2>
            <p className="mt-5 text-base leading-relaxed text-ink/70 sm:text-lg">
              En FisioMarca somos un centro especializado en fisioterapia y rehabilitación
              integral, enfocado en ayudarte a recuperar tu movilidad, disminuir el dolor y
              mejorar tu calidad de vida. Combinamos evaluación clínica personalizada, tratamientos
              basados en evidencia y un acompañamiento cercano en cada etapa de tu proceso.
              Nuestro equipo trabaja con calidez humana, compromiso y responsabilidad profesional
              para que cada paciente reciba una atención segura, efectiva y adaptada a sus
              necesidades.
            </p>

            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {commitments.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-ink shadow-sm shadow-ink/5"
                >
                  <CircleCheck className="h-5 w-5 shrink-0 text-teal" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="relative mx-auto max-w-md lg:max-w-none">
              <div
                aria-hidden="true"
                className="absolute -inset-3 -z-10 rounded-[2.5rem] bg-gradient-to-br from-teal/20 via-transparent to-coral/15"
              />
              <img
                src="/images/nosotros/doc.webp"
                alt="Terapeuta de FisioMarca atendiendo a un paciente"
                width={736}
                height={1104}
                loading="lazy"
                decoding="async"
                className="aspect-[4/5] w-full rounded-[2rem] object-cover shadow-2xl shadow-ink/15"
              />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading align="center" eyebrow="Lo que nos guía" title="Valores, visión y misión" />
          </Reveal>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {pillars.map((pillar, index) => (
              <Reveal key={pillar.title} delay={index * 0.08} className="h-full">
                <article className="flex h-full flex-col rounded-3xl border border-ink/5 bg-mist p-7">
                  <span
                    className={`grid h-12 w-12 place-items-center rounded-2xl ${pillar.accent}`}
                  >
                    <pillar.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-6 text-xl font-bold tracking-tight text-ink">
                    {pillar.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink/65">{pillar.text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <div className="overflow-hidden rounded-[2rem] shadow-2xl shadow-ink/15">
              <img
                src="/images/nosotros/docnos.webp"
                alt="Especialista de FisioMarca durante una sesión de terapia"
                width={736}
                height={1472}
                loading="lazy"
                decoding="async"
                className="aspect-[4/5] w-full object-cover"
              />
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-7">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Nuestro enfoque
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Atención cercana en cada sesión
            </h2>
            <p className="mt-5 text-base leading-relaxed text-ink/70 sm:text-lg">
              Cada tratamiento empieza por escucharte y entender tu caso. A partir de ahí,
              planteamos objetivos claros y te acompañamos con terapias seguras y efectivas.
            </p>

            <div className="mt-8 space-y-6">
              {approach.map((item) => (
                <div key={item.title} className="flex items-start gap-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <item.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold tracking-tight text-ink">{item.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink/65">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow="Instalaciones"
              title="Un espacio pensado para tu bienestar"
              description="Te esperamos en Los Olivos, Lima. Un ambiente cómodo y tranquilo para tu recuperación."
            />
          </Reveal>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.map((image, index) => (
              <Reveal key={image.src} delay={index * 0.06}>
                <figure className="group overflow-hidden rounded-3xl border border-ink/5 bg-mist">
                  <div className="overflow-hidden">
                    <img
                      src={image.src}
                      alt={image.alt}
                      loading="lazy"
                      decoding="async"
                      className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <figcaption className="p-5 text-sm font-semibold text-ink">
                    {image.caption}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.1}>
            <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-3xl border border-ink/5 bg-mist p-6 sm:flex-row sm:items-center sm:p-8">
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-bold text-ink">Ubicación</p>
                  <p className="mt-1 text-sm text-ink/65">{CLINIC.address}</p>
                  <p className="mt-1 text-sm text-ink/65">{CLINIC.schedule}</p>
                </div>
              </div>
              <a
                href={CLINIC.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
              >
                Ver en Google Maps
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      <CtaBand
        title="Conversemos sobre tu recuperación"
        description="Escríbenos o revisa nuestros servicios para dar el primer paso con un equipo que te acompaña."
      />
    </>
  )
}
