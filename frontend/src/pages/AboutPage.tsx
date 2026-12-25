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
    iconWrap:
      'bg-gradient-to-br from-coral to-ember text-night shadow-[0_14px_28px_-12px_rgba(255,107,74,0.7)]',
    span: 'lg:col-span-4',
  },
  {
    icon: Target,
    title: 'Misión',
    text: 'Brindar terapias efectivas y seguras con atención cálida y profesional.',
    iconWrap:
      'bg-gradient-to-br from-primary to-ocean text-white shadow-[0_14px_28px_-12px_rgba(11,110,143,0.7)]',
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
      {/* Portada oscura */}
      <section className="relative isolate overflow-hidden bg-night text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -left-32 -top-32 h-[30rem] w-[30rem] animate-aurora rounded-full bg-[radial-gradient(circle_at_center,rgba(25,179,166,0.42),transparent_65%)] blur-2xl" />
          <div className="absolute -right-24 top-0 h-[26rem] w-[26rem] animate-aurora rounded-full bg-[radial-gradient(circle_at_center,rgba(255,122,89,0.26),transparent_65%)] blur-2xl [animation-delay:-6s]" />
          <div className="bg-grid-fade absolute inset-0" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6 lg:px-8 lg:pb-32 lg:pt-40">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-aqua backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Nosotros
            </span>
            <h1 className="mt-6 max-w-4xl text-[2.5rem] font-extrabold leading-[1] tracking-[-0.04em] sm:text-5xl lg:text-6xl xl:text-7xl">
              Cuidamos tu movimiento,{' '}
              <span className="block font-display text-[1.1em] font-normal italic leading-[0.95] tracking-[-0.01em] text-accent-light">
                acompañamos tu recuperación
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/65 sm:text-lg">
              En FisioMarca ayudamos a recuperar movilidad, aliviar el dolor y mejorar la calidad
              de vida con terapias personalizadas y atención humana.
            </p>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-white/70">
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
            <p className="inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-ocean">
              <span aria-hidden="true" className="h-px w-7 bg-gradient-to-r from-teal to-coral" />
              ¿Quiénes somos?
            </p>
            <h2 className="mt-4 text-3xl font-extrabold leading-[1.04] tracking-[-0.035em] text-ink sm:text-4xl lg:text-[2.85rem]">
              Un centro especializado en fisioterapia y{' '}
              <em className="font-display font-normal italic text-primary">rehabilitación integral</em>
            </h2>
            <p className="mt-5 text-base leading-relaxed text-ink/60 sm:text-lg">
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
                  className="flex items-center gap-3 rounded-2xl border border-ink/[0.06] bg-white px-4 py-3.5 text-sm font-bold text-ink shadow-[0_12px_30px_-24px_rgba(7,24,38,0.5)]"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-teal to-aqua text-night">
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
                className="absolute -inset-3 -z-10 rotate-2 rounded-[2.75rem] bg-gradient-to-br from-teal/30 via-transparent to-coral/30"
              />
              <div className="overflow-hidden rounded-[2.25rem] border-[6px] border-white shadow-[0_45px_90px_-45px_rgba(7,24,38,0.55)]">
                <img
                  src="/images/nosotros/doc.webp"
                  alt="Terapeuta de FisioMarca atendiendo a un paciente"
                  width={736}
                  height={1104}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/5] w-full object-cover"
                />
              </div>

              <div className="absolute bottom-0 left-2 flex items-center gap-3 rounded-2xl border border-white/70 bg-white/95 px-4 py-3.5 shadow-[0_24px_50px_-24px_rgba(7,24,38,0.5)] backdrop-blur sm:left-6">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal to-aqua text-night">
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-extrabold text-ink">Los Olivos, Lima</span>
                  <span className="block text-xs font-medium text-ink/55">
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
        <div aria-hidden="true" className="bg-dots-light pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow="Lo que nos guía"
              title={
                <>
                  Valores, visión y{' '}
                  <em className="font-display font-normal italic text-primary">misión</em>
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
                  <article className="group relative flex h-full min-h-[15rem] flex-col justify-between overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#093f63] via-[#0b6e8f] to-[#0c7e96] p-7 text-white shadow-[0_30px_60px_-25px_rgba(9,63,99,0.65)] sm:p-8">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-10 -right-2 select-none font-display text-[12rem] italic leading-none text-white/10"
                    >
                      {pillar.title.charAt(0)}
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -left-10 -top-12 h-44 w-44 rounded-full bg-aqua/25 blur-3xl transition-transform duration-700 group-hover:scale-125"
                    />
                    <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.12] text-aqua ring-1 ring-white/20">
                      <pillar.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="relative mt-10">
                      <h3 className="text-2xl font-extrabold tracking-[-0.03em]">
                        {pillar.title}
                      </h3>
                      <p className="mt-2 max-w-xs text-[15px] leading-relaxed text-white/75">
                        {pillar.text}
                      </p>
                    </div>
                  </article>
                ) : (
                  <article className="group flex h-full min-h-[15rem] flex-col rounded-[2rem] border border-ink/[0.06] bg-mist p-7 transition duration-500 hover:-translate-y-1.5 hover:bg-white hover:shadow-[0_35px_60px_-35px_rgba(7,24,38,0.45)] sm:p-8">
                    <span
                      className={`grid h-12 w-12 place-items-center rounded-2xl ${pillar.iconWrap} transition duration-500 group-hover:-rotate-6`}
                    >
                      <pillar.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-7 text-2xl font-extrabold tracking-[-0.03em] text-ink">
                      {pillar.title}
                    </h3>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-ink/60">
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
                className="absolute -inset-4 -z-10 rounded-[2.75rem] bg-gradient-to-br from-primary/20 via-transparent to-teal/30 blur-sm"
              />
              <div className="overflow-hidden rounded-[2.25rem] shadow-[0_45px_90px_-45px_rgba(7,24,38,0.55)]">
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
              <div className="absolute right-3 top-6 flex items-center gap-2.5 rounded-2xl border border-white/15 bg-night/70 px-4 py-3 text-white shadow-xl backdrop-blur-md sm:right-6">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-coral to-ember text-night">
                  <HeartPulse className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-sm font-bold">Atención cercana</span>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-7">
            <p className="inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-ocean">
              <span aria-hidden="true" className="h-px w-7 bg-gradient-to-r from-teal to-coral" />
              Nuestro enfoque
            </p>
            <h2 className="mt-4 text-3xl font-extrabold leading-[1.04] tracking-[-0.035em] text-ink sm:text-4xl lg:text-[2.85rem]">
              Atención cercana en{' '}
              <em className="font-display font-normal italic text-primary">cada sesión</em>
            </h2>
            <p className="mt-5 text-base leading-relaxed text-ink/60 sm:text-lg">
              Cada tratamiento empieza por escucharte y entender tu caso. A partir de ahí,
              planteamos objetivos claros y te acompañamos con terapias seguras y efectivas.
            </p>

            <div className="mt-8 space-y-3">
              {approach.map((item, index) => (
                <div
                  key={item.title}
                  className="group flex items-start gap-4 rounded-2xl border border-transparent p-4 transition duration-300 hover:border-ink/[0.06] hover:bg-white hover:shadow-[0_20px_40px_-32px_rgba(7,24,38,0.5)]"
                >
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary to-ocean text-white shadow-[0_12px_24px_-12px_rgba(11,110,143,0.75)] transition duration-300 group-hover:-rotate-6">
                    <item.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="pt-0.5">
                    <div className="flex items-baseline gap-2.5">
                      <span
                        aria-hidden="true"
                        className="font-display text-base italic text-teal"
                      >
                        0{index + 1}
                      </span>
                      <h3 className="text-base font-extrabold tracking-[-0.02em] text-ink sm:text-lg">
                        {item.title}
                      </h3>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-ink/60 sm:text-[15px]">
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
              eyebrow="Instalaciones"
              title={
                <>
                  Un espacio pensado para tu{' '}
                  <em className="font-display font-normal italic text-primary">bienestar</em>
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
                  className={`group relative aspect-[4/3] overflow-hidden rounded-[1.75rem] bg-ink shadow-[0_24px_50px_-35px_rgba(7,24,38,0.6)] lg:aspect-auto lg:h-full ${
                    index === 0 ? 'lg:min-h-[28rem]' : 'lg:min-h-[13.5rem]'
                  }`}
                >
                  <img
                    src={image.src}
                    alt={image.alt}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/25 to-transparent"
                  />
                  <figcaption className="absolute inset-x-0 bottom-0 flex items-center gap-2.5 p-5 text-sm font-bold text-white sm:p-6">
                    <span className="font-display text-lg italic text-aqua">
                      0{index + 1}
                    </span>
                    {image.caption}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.1}>
            <div className="relative isolate mt-10 overflow-hidden rounded-[2rem] bg-night p-7 text-white shadow-[0_40px_80px_-45px_rgba(4,16,26,0.9)] sm:p-10">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <div className="absolute -left-16 -top-24 h-72 w-72 animate-aurora rounded-full bg-[radial-gradient(circle_at_center,rgba(25,179,166,0.45),transparent_65%)] blur-2xl" />
                <div className="absolute -bottom-24 right-10 h-64 w-64 animate-aurora rounded-full bg-[radial-gradient(circle_at_center,rgba(255,122,89,0.28),transparent_65%)] blur-2xl [animation-delay:-7s]" />
              </div>
              <div className="relative flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
                <div className="flex items-start gap-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-teal to-aqua text-night shadow-[0_16px_30px_-12px_rgba(25,179,166,0.7)]">
                    <MapPin className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-xl font-extrabold tracking-[-0.025em] text-white">
                      Ubicación
                    </h3>
                    <p className="mt-1.5 text-sm text-white/65">{CLINIC.address}</p>
                    <p className="mt-1 text-sm text-white/65">{CLINIC.schedule}</p>
                  </div>
                </div>
                <a
                  href={CLINIC.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-ember btn-lg w-full shrink-0 sm:w-auto"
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
            <em className="font-display font-normal italic text-accent-light">recuperación</em>
          </>
        }
        description="Escríbenos o revisa nuestros servicios para dar el primer paso con un equipo que te acompaña."
      />
    </>
  )
}
