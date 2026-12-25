import {
  Check,
  ClipboardList,
  Clock3,
  ExternalLink,
  Eye,
  HeartHandshake,
  HeartPulse,
  MapPin,
  MessagesSquare,
  Sparkles,
  Target,
  Timer,
} from 'lucide-react'
import { ButtonIcon } from '../components/ui/Button'
import { CtaBand } from '../components/ui/CtaBand'
import { Reveal } from '../components/ui/Reveal'
import { SectionHeading } from '../components/ui/SectionHeading'
import { CLINIC } from '../lib/constants'

const pillars = [
  {
    icon: HeartHandshake,
    title: 'Valores',
    text: 'Empatía, ética, excelencia y trabajo en equipo.',
    highlight: true,
  },
  {
    icon: Eye,
    title: 'Visión',
    text: 'Ser referencia en rehabilitación física en el Perú.',
    iconWrap: 'bg-aqua text-ink shadow-[3px_3px_0_0_#07131c]',
    span: 'lg:col-span-4',
  },
  {
    icon: Target,
    title: 'Misión',
    text: 'Brindar terapias efectivas y seguras con atención cálida y profesional.',
    iconWrap: 'bg-ink text-aqua shadow-[3px_3px_0_0_#5eead4]',
    span: 'lg:col-span-3',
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
    src: '/images/home/baner.webp',
    alt: 'Sesión de terapia en Temple',
    caption: 'Sesión de terapia',
  },
  {
    src: '/images/nosotros/doc.webp',
    alt: 'Acompañamiento de un terapeuta de Temple',
    caption: 'Acompañamiento cercano',
  },
  {
    src: '/images/nosotros/camilla.webp',
    alt: 'Técnicas manuales en Temple',
    caption: 'Técnicas manuales',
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
      {/* Portada oscura */}
      <section className="relative isolate overflow-hidden bg-ink text-paper">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="bg-grid-dark absolute inset-0" />
          <div className="absolute -left-20 bottom-0 h-56 w-56 bg-aqua/[0.06]" />
          <div className="absolute -right-8 top-10 h-40 w-40 border border-aqua/25" />
          <div className="absolute right-20 top-20 hidden h-12 w-12 bg-aqua/80 lg:block" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6 lg:px-8 lg:pb-32 lg:pt-40">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-[2px] border border-paper/20 px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-aqua">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Nosotros
            </span>
            <h1 className="mt-6 max-w-4xl font-display text-[2.7rem] font-extrabold uppercase leading-[0.88] tracking-[-0.05em] text-paper [font-stretch:82%] sm:text-5xl lg:text-6xl xl:text-7xl">
              Cuidamos tu movimiento,{' '}
              <span className="mt-2 block text-[0.8em] leading-[0.95]">
                <span className="inline-block bg-aqua px-2 pb-1.5 pt-0.5 text-ink">
                  acompañamos tu
                </span>{' '}
                <span className="inline-block bg-aqua px-2 pb-1.5 pt-0.5 text-ink">
                  recuperación
                </span>
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-[15px] leading-[1.7] text-paper/65 sm:text-base">
              En Temple ayudamos a recuperar movilidad, aliviar el dolor y mejorar la calidad
              de vida con terapias personalizadas y atención humana.
            </p>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-paper/70">
              <li className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-aqua" aria-hidden="true" />
                {CLINIC.address}
              </li>
              <li className="inline-flex items-center gap-2">
                <Clock3 className="h-4 w-4 text-aqua" aria-hidden="true" />
                {CLINIC.schedule}
              </li>
              <li className="inline-flex items-center gap-2">
                <Timer className="h-4 w-4 text-aqua" aria-hidden="true" />
                {CLINIC.sessionDuration}
              </li>
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Quiénes somos */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <p className="inline-flex items-center gap-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
              <span aria-hidden="true" className="h-[2px] w-4 bg-ink" />
              ¿Quiénes somos?
            </p>
            <h2 className="mt-4 font-display text-3xl font-extrabold uppercase leading-[0.95] tracking-[-0.04em] text-ink [font-stretch:86%] sm:text-4xl lg:text-[2.85rem]">
              Un centro especializado en fisioterapia y{' '}
              <em className="not-italic bg-aqua px-1.5 text-ink">rehabilitación integral</em>
            </h2>
            <p className="mt-5 text-[15px] leading-[1.75] text-ink/65 sm:text-base">
              En Temple somos un centro especializado en fisioterapia y rehabilitación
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
                  className="flex items-center gap-3 rounded-[2px] border border-ink/15 bg-white px-4 py-3.5 text-sm font-bold text-ink"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[2px] bg-aqua text-ink">
                    <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="relative mx-auto w-full max-w-md pb-8 lg:max-w-none">
              <div
                aria-hidden="true"
                className="absolute inset-0 translate-x-3 translate-y-3 bg-aqua"
              />
              <div className="relative overflow-hidden rounded-[3px] border border-ink bg-ink p-1.5">
                <img
                  src="/images/nosotros/doc.webp"
                  alt="Terapeuta de Temple atendiendo a un paciente"
                  width={736}
                  height={1104}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/5] w-full rounded-[2px] object-cover grayscale contrast-[1.05]"
                />
              </div>

              <div className="absolute bottom-0 left-2 flex items-center gap-3 rounded-[2px] border border-ink/20 bg-white px-4 py-3.5 shadow-[4px_4px_0_0_#07131c] sm:left-6">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[2px] bg-aqua text-ink">
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-extrabold text-ink">Los Olivos, Lima</span>
                  <span className="mt-0.5 block font-mono text-[9px] font-medium uppercase tracking-[0.08em] text-ink/55">
                    Atención personalizada
                  </span>
                </span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Valores, visión y misión */}
      <section className="relative overflow-hidden bg-white py-20 lg:py-28">
        <div aria-hidden="true" className="bg-grid-light pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow="Lo que nos guía"
              title={
                <>
                  Valores, visión y{' '}
                  <em className="not-italic bg-aqua px-1.5 text-ink">misión</em>
                </>
              }
            />
          </Reveal>

          <div className="mt-12 grid gap-5 md:grid-cols-3 lg:grid-cols-12">
            {pillars.map((pillar, index) => (
              <Reveal
                key={pillar.title}
                delay={index * 0.08}
                className={`h-full ${pillar.highlight ? 'lg:col-span-5' : pillar.span}`}
              >
                {pillar.highlight ? (
                  <article className="group relative flex h-full min-h-[15rem] flex-col justify-between overflow-hidden rounded-[3px] border border-aqua/35 bg-ink p-7 text-paper shadow-[6px_6px_0_0_#5eead4] sm:p-8">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-8 -right-2 select-none font-display text-[12rem] font-extrabold uppercase leading-none text-paper/[0.06] [font-stretch:82%]"
                    >
                      {pillar.title.charAt(0)}
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -left-12 -top-12 h-44 w-44 border border-aqua/20 transition-transform duration-700 group-hover:scale-105"
                    />
                    <span className="relative grid h-12 w-12 place-items-center rounded-[2px] border border-aqua/30 bg-aqua/10 text-aqua">
                      <pillar.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="relative mt-10">
                      <h3 className="font-display text-2xl font-extrabold uppercase leading-[0.95] tracking-[-0.03em] [font-stretch:88%]">
                        {pillar.title}
                      </h3>
                      <p className="mt-2 max-w-xs text-[15px] leading-relaxed text-paper/70">
                        {pillar.text}
                      </p>
                    </div>
                  </article>
                ) : (
                  <article className="group flex h-full min-h-[15rem] flex-col rounded-[3px] border border-ink/15 bg-mist p-7 transition duration-300 hover:-translate-y-1 hover:border-ink/50 hover:bg-white sm:p-8">
                    <span
                      className={`grid h-12 w-12 place-items-center rounded-[2px] ${pillar.iconWrap} transition duration-300 group-hover:-rotate-3`}
                    >
                      <pillar.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-7 font-display text-2xl font-extrabold uppercase leading-[0.95] tracking-[-0.03em] text-ink [font-stretch:88%]">
                      {pillar.title}
                    </h3>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-ink/65">
                      {pillar.text}
                    </p>
                  </article>
                )}
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Nuestro enfoque */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              <div
                aria-hidden="true"
                className="absolute inset-0 translate-x-4 translate-y-4 bg-aqua"
              />
              <div className="relative overflow-hidden rounded-[3px] border border-ink bg-ink p-1.5">
                <img
                  src="/images/nosotros/docnos.webp"
                  alt="Especialista de Temple durante una sesión de terapia"
                  width={736}
                  height={1472}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/5] w-full rounded-[2px] object-cover grayscale contrast-[1.05]"
                />
              </div>
              <div className="absolute right-3 top-6 flex items-center gap-2.5 rounded-[2px] border border-paper/20 bg-ink px-4 py-3 text-paper shadow-[4px_4px_0_0_#5eead4] sm:right-6">
                <span className="grid h-9 w-9 place-items-center rounded-[2px] bg-aqua text-ink">
                  <HeartPulse className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-sm font-bold">Atención cercana</span>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-7">
            <p className="inline-flex items-center gap-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
              <span aria-hidden="true" className="h-[2px] w-4 bg-ink" />
              Nuestro enfoque
            </p>
            <h2 className="mt-4 font-display text-3xl font-extrabold uppercase leading-[0.95] tracking-[-0.04em] text-ink [font-stretch:86%] sm:text-4xl lg:text-[2.85rem]">
              Atención cercana en{' '}
              <em className="not-italic bg-aqua px-1.5 text-ink">cada sesión</em>
            </h2>
            <p className="mt-5 text-[15px] leading-[1.75] text-ink/65 sm:text-base">
              Cada tratamiento empieza por escucharte y entender tu caso. A partir de ahí,
              planteamos objetivos claros y te acompañamos con terapias seguras y efectivas.
            </p>

            <div className="mt-8 space-y-3">
              {approach.map((item, index) => (
                <div
                  key={item.title}
                  className="group flex items-start gap-4 rounded-[2px] border border-transparent p-4 transition duration-300 hover:border-ink/20 hover:bg-white"
                >
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[2px] bg-ink text-aqua shadow-[3px_3px_0_0_#5eead4] transition duration-300 group-hover:-rotate-3">
                    <item.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="pt-0.5">
                    <div className="flex items-baseline gap-2.5">
                      <span
                        aria-hidden="true"
                        className="font-mono text-[10px] font-semibold tracking-[0.1em] text-ink/55"
                      >
                        0{index + 1}
                      </span>
                      <h3 className="text-base font-extrabold tracking-[-0.015em] text-ink sm:text-lg">
                        {item.title}
                      </h3>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-ink/65 sm:text-[15px]">
                      {item.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Instalaciones */}
      <section className="relative overflow-hidden bg-white py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow="Galería"
              title={
                <>
                  Un espacio pensado para tu{' '}
                  <em className="not-italic bg-aqua px-1.5 text-ink">bienestar</em>
                </>
              }
              description="Te esperamos en Los Olivos, Lima. Un ambiente cómodo y tranquilo para tu recuperación."
            />
          </Reveal>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:auto-rows-[13.5rem] lg:grid-cols-3">
            {gallery.map((image, index) => (
              <Reveal
                key={image.src}
                delay={index * 0.06}
                className={`h-full ${index === 0 ? 'sm:col-span-2 lg:col-span-2 lg:row-span-2' : ''}`}
              >
                <figure
                  className={`group relative aspect-[4/3] overflow-hidden rounded-[3px] border border-ink/15 bg-ink lg:aspect-auto lg:h-full ${
                    index === 0 ? 'lg:min-h-[28rem]' : 'lg:min-h-[13.5rem]'
                  }`}
                >
                  <img
                    src={image.src}
                    alt={image.alt}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover grayscale contrast-[1.05] transition duration-500 ease-out group-hover:scale-[1.04] group-hover:grayscale-0"
                  />
                  <figcaption className="absolute inset-x-2.5 bottom-2.5 flex items-center gap-2.5 rounded-[2px] border border-paper/15 bg-ink px-4 py-3 text-sm font-bold text-paper">
                    <span className="font-mono text-[10px] font-semibold tracking-[0.1em] text-aqua">
                      0{index + 1}
                    </span>
                    {image.caption}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.1}>
            <div className="relative isolate mt-10 overflow-hidden rounded-[3px] border border-paper/15 bg-ink p-7 text-paper sm:p-10">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <div className="bg-grid-dark absolute inset-0" />
                <div className="absolute -left-10 -top-10 h-36 w-36 bg-aqua/15" />
                <div className="absolute -bottom-10 right-10 h-24 w-24 border border-aqua/35" />
              </div>
              <div className="relative flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
                <div className="flex items-start gap-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[2px] bg-aqua text-ink shadow-[3px_3px_0_0_#f4f1ea]">
                    <MapPin className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-extrabold uppercase tracking-[-0.02em] text-paper [font-stretch:90%]">
                      Ubicación
                    </h3>
                    <p className="mt-1.5 text-sm text-paper/65">{CLINIC.address}</p>
                    <p className="mt-1 text-sm text-paper/65">{CLINIC.schedule}</p>
                  </div>
                </div>
                <a
                  href={CLINIC.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-lg w-full shrink-0 sm:w-auto"
                >
                  Ver en Google Maps
                  <ButtonIcon>
                    <ExternalLink className="h-4 w-4" />
                  </ButtonIcon>
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <CtaBand
        title={
          <>
            Conversemos sobre tu{' '}
            <em className="not-italic text-aqua">recuperación</em>
          </>
        }
        description="Escríbenos o revisa nuestros servicios para dar el primer paso con un equipo que te acompaña."
      />
    </>
  )
}
