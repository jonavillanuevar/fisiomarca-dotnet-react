import { ArrowUpRight, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Reveal } from '../components/ui/Reveal'

const values = [
  {
    icon: '/images/nosotros/valores.webp',
    title: 'Valores',
    text: 'Empatía, ética, excelencia y trabajo en equipo.',
  },
  {
    icon: '/images/nosotros/vision.webp',
    title: 'Visión',
    text: 'Ser referencia en rehabilitación física en el Perú.',
  },
  {
    icon: '/images/nosotros/mision.webp',
    title: 'Misión',
    text: 'Brindar terapias efectivas y seguras con atención cálida y profesional.',
  },
]

const commitments = [
  'Evaluación clínica personalizada',
  'Tratamientos basados en evidencia',
  'Acompañamiento en cada etapa',
  'Atención humana y profesional',
]

const sedes = ['Ventanilla', 'Miraflores', 'Surco', 'Los Olivos', 'San Miguel', 'Callao - Minka']

const sedeImages = [
  { src: '/images/sedes/recepcion.webp', alt: 'Recepción de FisioMarca' },
  { src: '/images/sedes/espera.webp', alt: 'Sala de espera de FisioMarca' },
  { src: '/images/sedes/camilla.webp', alt: 'Área de camillas de FisioMarca' },
]

export function AboutPage() {
  const [sedeIndex, setSedeIndex] = useState(0)

  const prevSede = () => setSedeIndex((index) => (index - 1 + sedeImages.length) % sedeImages.length)
  const nextSede = () => setSedeIndex((index) => (index + 1) % sedeImages.length)

  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy pb-24 pt-36 text-white lg:pb-28 lg:pt-44">
        <img
          src="/images/nosotros/docnos.webp"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-35"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-navy-deep via-navy/90 to-navy/55" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full bg-electric/25 blur-3xl"
        />
        <div className="v2-container relative">
          <Reveal>
            <span className="v2-chip border border-white/20 bg-white/10 text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-electric-soft" aria-hidden="true" />
              Nosotros
            </span>
            <h1 className="mt-6 max-w-4xl text-[2.5rem] font-extrabold leading-[1] tracking-[-0.045em] sm:text-5xl lg:text-6xl">
              Cuidamos tu movimiento,
              <span className="block text-electric-soft">acompañamos tu recuperación.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg">
              En FisioMarca ayudamos a recuperar movilidad, aliviar el dolor y mejorar la calidad de
              vida con terapias personalizadas y atención humana.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Quiénes somos */}
      <section className="py-24 lg:py-28">
        <div className="v2-container">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <Reveal className="lg:col-span-7">
              <span className="v2-eyebrow text-electric">
                <span className="h-1.5 w-1.5 rounded-full bg-electric" aria-hidden="true" />
                ¿Quiénes somos?
              </span>
              <h2 className="v2-section-title mt-5">
                Un centro especializado en fisioterapia y rehabilitación integral.
              </h2>
              <p className="mt-5 text-base leading-relaxed text-muted">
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
                    className="flex items-center gap-2.5 rounded-2xl border border-line bg-white px-4 py-3.5 text-sm font-bold text-ink"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-electric" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </Reveal>

            <Reveal delay={0.08} className="lg:col-span-5">
              <div className="relative">
                <div aria-hidden="true" className="absolute -right-4 -top-4 h-full w-full rounded-[2.3rem] bg-electric/15" />
                <div className="relative overflow-hidden rounded-[2.3rem] bg-navy shadow-[0_28px_60px_-35px_rgba(3,15,43,0.6)]">
                  <img
                    src="/images/nosotros/doc.webp"
                    alt="Terapeuta de FisioMarca atendiendo a un paciente"
                    loading="lazy"
                    decoding="async"
                    className="aspect-[4/5] w-full object-cover"
                  />
                  <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-navy-deep/75 via-transparent to-transparent" />
                  <span className="v2-chip absolute left-5 top-5 bg-white/95 text-navy">
                    Los Olivos, Lima
                  </span>
                  <p className="absolute bottom-6 left-6 right-6 text-sm font-bold text-white">
                    Atención personalizada en cada sesión
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Valores, visión y misión */}
      <section className="bg-mist py-20 lg:py-24">
        <div className="v2-container">
          <Reveal className="mx-auto max-w-2xl text-center">
            <span className="v2-eyebrow text-electric">
              <span className="h-1.5 w-1.5 rounded-full bg-electric" aria-hidden="true" />
              Lo que nos guía
            </span>
            <h2 className="v2-section-title mt-5">Valores, visión y misión.</h2>
          </Reveal>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {values.map((value, index) => (
              <Reveal key={value.title} delay={index * 0.06}>
                <article className="flex h-full flex-col items-center rounded-[2rem] border border-line bg-white p-8 text-center shadow-[0_20px_50px_-40px_rgba(3,15,43,0.5)]">
                  <span className="grid h-24 w-24 place-items-center rounded-full bg-mist">
                    <img
                      src={value.icon}
                      alt=""
                      className="h-16 w-16 object-contain"
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                  <h3 className="mt-6 text-2xl font-extrabold tracking-[-0.03em] text-ink">
                    {value.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted">{value.text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Nuestras sedes */}
      <section className="relative overflow-hidden bg-navy py-24 text-white lg:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-16 h-96 w-96 rounded-full bg-electric/20 blur-3xl"
        />
        <div className="v2-container relative">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <Reveal className="lg:col-span-5">
              <span className="v2-eyebrow text-electric-soft">
                <span className="h-1.5 w-1.5 rounded-full bg-electric-soft" aria-hidden="true" />
                Cobertura
              </span>
              <h2 className="v2-section-title mt-5">Nuestras sedes.</h2>
              <p className="mt-5 max-w-md text-base leading-relaxed text-white/70">
                Estamos cerca de ti. Conoce nuestras sedes y el espacio pensado para tu recuperación.
              </p>

              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {sedes.map((sede) => (
                  <div
                    key={sede}
                    className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3.5 text-sm font-bold text-white/90"
                  >
                    <span className="h-2 w-2 shrink-0 rounded-full bg-electric-soft shadow-[0_0_0_5px_rgba(111,155,255,0.15)]" aria-hidden="true" />
                    {sede}
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.08} className="lg:col-span-7">
              <div className="relative overflow-hidden rounded-[2.2rem] border border-white/10 bg-navy-soft">
                <img
                  key={sedeImages[sedeIndex].src}
                  src={sedeImages[sedeIndex].src}
                  alt={sedeImages[sedeIndex].alt}
                  className="aspect-[4/3] w-full object-cover lg:aspect-[16/11]"
                />
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-navy-deep/55 via-transparent to-transparent" />

                <button
                  type="button"
                  onClick={prevSede}
                  aria-label="Imagen anterior de sede"
                  className="absolute left-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-navy-deep/60 text-white backdrop-blur transition hover:bg-white hover:text-navy"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={nextSede}
                  aria-label="Imagen siguiente de sede"
                  className="absolute right-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-navy-deep/60 text-white backdrop-blur transition hover:bg-white hover:text-navy"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>

                <div className="absolute bottom-5 left-0 right-0 flex justify-center gap-2">
                  {sedeImages.map((image, index) => (
                    <button
                      key={image.src}
                      type="button"
                      onClick={() => setSedeIndex(index)}
                      aria-label={`Ver imagen ${index + 1} de ${sedeImages.length}`}
                      aria-current={index === sedeIndex}
                      className={`h-1.5 rounded-full transition-all ${
                        index === sedeIndex ? 'w-7 bg-white' : 'w-3 bg-white/45 hover:bg-white/75'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-white py-20 lg:py-24">
        <div className="v2-container">
          <Reveal>
            <div className="v2-blue-pattern rounded-[2.3rem] px-6 py-14 text-center text-white sm:px-12 lg:py-16">
              <h2 className="v2-section-title mx-auto max-w-3xl text-white">
                Conversemos sobre tu recuperación.
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/80">
                Escríbenos o revisa nuestros servicios para dar el primer paso con un equipo que te
                acompaña.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link to="/servicios" className="v2-btn v2-btn-white">
                  Ver servicios
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to="/#contacto" className="v2-btn v2-btn-outline-light">
                  Contáctanos
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  )
}
